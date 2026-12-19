import { INITIAL_MOCK_LEADS } from '../data/mockStore';
import type {
  CreateLeadDto,
  LeadRecord,
  LeadsListResponse,
  LeadStatus,
  UpdateLeadDto,
} from '../types/lead';
import { api } from './api';
import { authService } from './authService';

let mockLeads: LeadRecord[] = [...INITIAL_MOCK_LEADS];

interface ApiLead {
  id: string;
  email: string;
  name: string;
  company: string;
  userId?: string | null;
  campaignId?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
}

function normalizeLead(l: ApiLead): LeadRecord {
  const status = (['pending', 'sent', 'failed'].includes(l.status)
    ? l.status
    : 'pending') as LeadStatus;

  return {
    id: l.id,
    email: l.email,
    name: l.name,
    company: l.company,
    userId: l.userId ?? null,
    campaignId: l.campaignId ?? null,
    status,
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
  };
}

export const leadService = {
  async getAll(): Promise<LeadsListResponse> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { data } = await api.get<ApiLead[]>('/leads');
      return {
        leads: data.map(normalizeLead),
        isMockData: false,
      };
    }

    await new Promise((resolve) => setTimeout(resolve, 180));
    return {
      leads: [...mockLeads],
      isMockData: true,
    };
  },

  async create(dto: CreateLeadDto): Promise<LeadRecord> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { data } = await api.post<ApiLead>('/leads', {
        email: dto.email,
        name: dto.name,
        company: dto.company,
      });
      return normalizeLead(data);
    }

    await new Promise((resolve) => setTimeout(resolve, 200));
    const now = new Date().toISOString();
    const created: LeadRecord = {
      id: `lead_${Date.now()}`,
      email: dto.email,
      name: dto.name,
      company: dto.company,
      campaignId: dto.campaignId ?? null,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    };
    mockLeads = [created, ...mockLeads];
    return created;
  },

  async update(id: string, dto: UpdateLeadDto): Promise<LeadRecord> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      const { data } = await api.put<ApiLead>(`/leads/${id}`, dto);
      return normalizeLead(data);
    }

    await new Promise((resolve) => setTimeout(resolve, 180));
    const idx = mockLeads.findIndex((l) => l.id === id);
    if (idx === -1) throw new Error('Lead not found.');

    const updated: LeadRecord = {
      ...mockLeads[idx],
      ...dto,
      updatedAt: new Date().toISOString(),
    };
    mockLeads = mockLeads.map((l) => (l.id === id ? updated : l));
    return updated;
  },

  async remove(id: string): Promise<void> {
    const session = authService.getStoredSession();
    if (session && !session.isMockSession) {
      await api.delete(`/leads/${id}`);
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 180));
    mockLeads = mockLeads.filter((l) => l.id !== id);
  },
};
