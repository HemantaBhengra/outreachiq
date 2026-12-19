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
}

function normalizeCampaign(c: ApiCampaign): CampaignRecord {
  const status = (['draft', 'active', 'paused', 'completed'].includes(c.status)
    ? c.status
    : 'draft') as CampaignStatus;

  return {
    id: c.id,
    name: c.name,
    subject: c.subject,
    body: c.body,
    userId: c.userId,
    status,
    totalRecipients: 0,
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

      return {
        campaigns: data.campaigns.map(normalizeCampaign),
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
      const { data } = await api.post<ApiCampaign>('/campaigns', {
        name: dto.name,
        subject: dto.subject,
        body: dto.body,
      });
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
      const { data } = await api.put<ApiCampaign>(`/campaigns/${id}`, dto);
      return normalizeCampaign(data);
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
    const idx = mockCampaigns.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Campaign not found.');

    const updated: CampaignRecord = {
      ...mockCampaigns[idx],
      ...dto,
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

  async getDashboardOverview(): Promise<DashboardData> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      try {
        const { campaigns, total } = await this.getAll(1, 5);
        const activeCount = campaigns.filter(
          (c) => c.status === 'active'
        ).length;
        const completedCount = campaigns.filter(
          (c) => c.status === 'completed'
        ).length;

        return {
          ...MOCK_DASHBOARD_DATA,
          isMockData: false,
          stats: {
            ...MOCK_DASHBOARD_DATA.stats,
            totalCampaigns: total,
            activeCampaigns: activeCount,
            completedCampaigns: completedCount,
          },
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
      } catch {
        return MOCK_DASHBOARD_DATA;
      }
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
