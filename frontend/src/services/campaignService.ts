import { MOCK_DASHBOARD_DATA } from '../data/mockDashboard';
import { INITIAL_MOCK_CAMPAIGNS } from '../data/mockStore';
import type {
  CampaignRecord,
  CampaignsListResponse,
  CreateCampaignDto,
  UpdateCampaignDto,
} from '../types/campaign';
import type { CampaignStatus, DashboardData } from '../types/dashboard';
import { api } from './api';
import { authService } from './authService';
import { emailJobService } from './emailJobService';

let mockCampaigns: CampaignRecord[] = [...INITIAL_MOCK_CAMPAIGNS];

interface ApiCampaign {
  id: string;
  name: string;
  subject: string;
  body: string;
  userId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  leads?: Array<{ id: string }>;
}

interface ApiCampaignStats {
  totalLeads: number;
  pendingLeads: number;
  sentDeliveries: number;
  acceptedDeliveries: number;
  processingDeliveries: number;
  failedDeliveries: number;
}

function normalizeCampaign(c: ApiCampaign): CampaignRecord {
  const status = (c.status === 'queued' || c.status === 'processing'
    ? c.status
    : ['draft', 'active', 'paused', 'completed', 'failed'].includes(c.status)
      ? c.status
      : 'draft') as CampaignStatus;

  return {
    id: c.id,
    name: c.name,
    subject: c.subject,
    body: c.body,
    userId: c.userId,
    status,
    totalRecipients: c.leads?.length ?? 0,
    sentCount: 0,
    failedCount: 0,
    pendingCount: 0,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export const campaignService = {
  async getAll(page = 1, limit = 50): Promise<CampaignsListResponse> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { data } = await api.get<{
        campaigns: ApiCampaign[];
        total: number;
      }>('/campaigns', { params: { page, limit } });

      const campaigns = await Promise.all(data.campaigns.map(async (campaign) => {
        const normalized = normalizeCampaign(campaign);
        const { data: stats } = await api.get<ApiCampaignStats>(`/campaigns/${campaign.id}/stats`);
        return {
          ...normalized,
          totalRecipients: stats.totalLeads,
          sentCount: stats.sentDeliveries + stats.acceptedDeliveries,
          failedCount: stats.failedDeliveries,
          pendingCount: stats.pendingLeads + stats.processingDeliveries,
        };
      }));
      return {
        campaigns,
        total: data.total,
        isMockData: false,
      };
    }

    await new Promise((resolve) => setTimeout(resolve, 180));
    return {
      campaigns: [...mockCampaigns],
      total: mockCampaigns.length,
      isMockData: true,
    };
  },

  async getById(id: string): Promise<CampaignRecord | null> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { data } = await api.get<ApiCampaign>(`/campaigns/${id}`);
      return normalizeCampaign(data);
    }

    return mockCampaigns.find((c) => c.id === id) ?? null;
  },

  async create(dto: CreateCampaignDto): Promise<CampaignRecord> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      if (dto.status === 'active' && !dto.leadIds?.length) {
        throw new Error('Select at least one consented recipient before launching this campaign.');
      }
      const { data } = await api.post<ApiCampaign>('/campaigns', {
        name: dto.name,
        subject: dto.subject,
        body: dto.body,
      });
      for (const leadId of dto.leadIds ?? []) {
        await api.put(`/leads/${leadId}`, { campaignId: data.id });
      }
      if (dto.status === 'active') {
        const { data: launched } = await api.post<{ status: 'queued' }>(`/campaigns/${data.id}/launch`);
        return { ...normalizeCampaign(data), status: launched.status };
      }
      return normalizeCampaign(data);
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
    const now = new Date().toISOString();
    const recipientCount = dto.leadIds?.length ?? 0;
    const created: CampaignRecord = {
      id: `cmp_${Date.now()}`,
      name: dto.name,
      subject: dto.subject,
      body: dto.body,
      status: dto.status ?? 'draft',
      totalRecipients: recipientCount,
      sentCount: 0,
      failedCount: 0,
      pendingCount: recipientCount,
      createdAt: now,
      updatedAt: now,
    };
    mockCampaigns = [created, ...mockCampaigns];
    return created;
  },

  async update(id: string, dto: UpdateCampaignDto): Promise<CampaignRecord> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { status, leadIds, ...content } = dto;
      const { data } = await api.put<ApiCampaign>(`/campaigns/${id}`, content);
      if (leadIds) {
        const { data: existing } = await api.get<ApiCampaign & { leads?: Array<{ id: string }> }>(`/campaigns/${id}`);
        const selected = new Set(leadIds);
        for (const lead of existing.leads ?? []) {
          if (!selected.has(lead.id)) await api.put(`/leads/${lead.id}`, { campaignId: null });
        }
        for (const leadId of leadIds) await api.put(`/leads/${leadId}`, { campaignId: id });
      }
      if (status === 'paused') return this.pause(id);
      if (status === 'active' || status === 'queued') return this.resume(id);
      return normalizeCampaign(data);
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
    const idx = mockCampaigns.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Campaign not found.');

    const updated: CampaignRecord = {
      ...mockCampaigns[idx],
      ...dto,
      totalRecipients: dto.leadIds?.length ?? mockCampaigns[idx].totalRecipients,
      updatedAt: new Date().toISOString(),
    };
    mockCampaigns = mockCampaigns.map((c) => (c.id === id ? updated : c));
    return updated;
  },

  async remove(id: string): Promise<void> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      await api.delete(`/campaigns/${id}`);
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
    mockCampaigns = mockCampaigns.filter((c) => c.id !== id);
  },

  async launch(id: string) {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { data } = await api.post<{
        campaignId: string;
        status: 'queued';
        totalRecipients: number;
        enqueuedCount: number;
        failedEnqueueCount: number;
      }>(`/campaigns/${id}/launch`);
      return data;
    }
    const campaign = mockCampaigns.find((item) => item.id === id);
    if (!campaign || campaign.totalRecipients < 1) throw new Error('Add recipients before launching this campaign.');
    campaign.status = 'queued';
    return { campaignId: id, status: 'queued' as const, totalRecipients: campaign.totalRecipients, enqueuedCount: campaign.totalRecipients, failedEnqueueCount: 0 };
  },

  async pause(id: string) {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { data } = await api.post<ApiCampaign>(`/campaigns/${id}/pause`);
      return normalizeCampaign(data);
    }
    return this.update(id, { status: 'paused' });
  },

  async resume(id: string) {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { data } = await api.post<ApiCampaign>(`/campaigns/${id}/resume`);
      return normalizeCampaign(data);
    }
    return this.update(id, { status: 'queued' });
  },

  async getDashboardOverview(): Promise<DashboardData> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const [{ data: summary }, { campaigns }, recentJobs, retries, deadLetters] = await Promise.all([
        api.get<{
          totalCampaigns: number; activeCampaigns: number; completedCampaigns: number;
          totalLeads: number; totalDeliveries: number; emailsSent: number;
          deliveredEmails: number; failedEmails: number; pendingEmails: number;
          deliverySuccessRate: number; campaignCompletionRate: number;
        }>('/analytics'),
        this.getAll(1, 5),
        emailJobService.getAll(),
        emailJobService.getRetries(),
        emailJobService.getDeadLetters(),
      ]);
      const totalQueued = summary.totalDeliveries;
      return {
          isMockData: false,
          stats: {
            totalCampaigns: summary.totalCampaigns,
            activeCampaigns: summary.activeCampaigns,
            completedCampaigns: summary.completedCampaigns,
            totalLeads: summary.totalLeads,
            emailsSent: summary.emailsSent,
            deliveredEmails: summary.deliveredEmails,
            openRate: 0,
            replyRate: 0,
            pendingEmails: summary.pendingEmails,
            failedEmails: summary.failedEmails,
          },
          performance: {
            deliveryRate: summary.deliverySuccessRate,
            completionRate: summary.campaignCompletionRate,
            bounceOrFailureRate: totalQueued ? summary.failedEmails / totalQueued * 100 : 0,
            totalQueued,
            sentCount: summary.emailsSent,
            pendingCount: summary.pendingEmails,
            failedCount: summary.failedEmails,
          },
          activitySeries: [],
          recentActivity: recentJobs.slice(0, 6).map((job) => ({
            id: job.id,
            recipientEmail: job.recipientEmail,
            recipientName: job.recipientEmail,
            campaignName: job.campaignName,
            status: job.status === 'waiting' ? 'pending' as const : job.status === 'active' ? 'processing' as const : job.status === 'delayed' ? 'pending' as const : job.status === 'completed' ? 'sent' as const : 'failed' as const,
            timestamp: job.processedAt ?? job.createdAt,
          })),
          failedJobs: [
            ...retries.filter((job) => job.status === 'failed').map((job) => ({
              id: job.id,
              jobId: job.id,
              campaignName: job.campaignName,
              recipientEmail: job.recipientEmail,
              errorMessage: job.errorMessage ?? 'Email job failed.',
              attempts: job.attempts,
              maxAttempts: job.maxAttempts,
              inDeadLetterQueue: false,
              failedAt: job.failedAt ?? job.createdAt,
            })),
            ...deadLetters.map((job) => ({
              id: job.id,
              jobId: job.originalJobId ?? job.id,
              campaignName: job.campaignName,
              recipientEmail: job.recipientEmail,
              errorMessage: job.errorMessage,
              attempts: job.attempts,
              maxAttempts: job.attempts,
              inDeadLetterQueue: true,
              failedAt: job.failedAt,
            })),
          ].slice(0, 5),
          recentCampaigns: campaigns.map((c) => ({
            id: c.id,
            name: c.name,
            subject: c.subject,
            status: c.status,
            totalRecipients: c.totalRecipients,
            sentCount: c.sentCount,
            failedCount: c.failedCount,
            updatedAt: c.updatedAt,
          })),
        };
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
    return {
      ...MOCK_DASHBOARD_DATA,
      stats: {
        ...MOCK_DASHBOARD_DATA.stats,
        totalCampaigns: mockCampaigns.length,
        activeCampaigns: mockCampaigns.filter((c) => c.status === 'active')
          .length,
        completedCampaigns: mockCampaigns.filter(
          (c) => c.status === 'completed'
        ).length,
      },
      recentCampaigns: mockCampaigns.slice(0, 5).map((c) => ({
        id: c.id,
        name: c.name,
        subject: c.subject,
        status: c.status,
        totalRecipients: c.totalRecipients,
        sentCount: c.sentCount,
        failedCount: c.failedCount,
        updatedAt: c.updatedAt,
      })),
    };
  },
};
