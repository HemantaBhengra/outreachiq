export type LeadStatus = 'pending' | 'sent' | 'failed';

export interface LeadRecord {
  id: string;
  email: string;
  name: string;
  company: string;
  userId?: string | null;
  campaignId?: string | null;
  consentAt?: string | null;
  consentSource?: string | null;
  status: LeadStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLeadDto {
  email: string;
  name: string;
  company: string;
  campaignId?: string | null;
  consentAt?: string | null;
  consentSource?: string | null;
}

export interface UpdateLeadDto {
  email?: string;
  name?: string;
  company?: string;
  campaignId?: string | null;
  consentAt?: string | null;
  consentSource?: string | null;
  status?: LeadStatus;
}

export interface LeadsListResponse {
  leads: LeadRecord[];
  isMockData: boolean;
}
