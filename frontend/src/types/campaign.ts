import type { CampaignStatus } from './dashboard';

export interface CampaignRecord {
  id: string;
  name: string;
  subject: string;
  body: string;
  userId?: string;
  status: CampaignStatus;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  pendingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCampaignDto {
  name: string;
  subject: string;
  body: string;
  status?: CampaignStatus;
  leadIds?: string[];
}

export interface UpdateCampaignDto {
  name?: string;
  subject?: string;
  body?: string;
  status?: CampaignStatus;
  leadIds?: string[];
}

export interface CampaignsListResponse {
  campaigns: CampaignRecord[];
  total: number;
  isMockData: boolean;
}
