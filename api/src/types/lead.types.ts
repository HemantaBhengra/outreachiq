export type LeadStatus = "pending" | "sent" | "failed" | "contacted" | "replied";

export interface Lead {
  id: string;
  email: string;
  name: string;
  company: string;
  userId?: string | null;
  campaignId?: string | null;
  status: string;
  consentAt?: Date | null;
  consentSource?: string | null;
  createdAt: Date;
  updatedAt?: Date;
}

export type CreateLeadInput = Omit<Lead, "id" | "createdAt" | "updatedAt" | "status">;

export interface UpdateLeadInput {
  email?: string;
  name?: string;
  company?: string;
  campaignId?: string | null;
  status?: LeadStatus;
  consentAt?: Date | null;
  consentSource?: string | null;
}

export interface LeadQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  campaignId?: string;
}

export interface PaginatedLeadsResult {
  leads: Lead[];
  total: number;
  page: number;
  limit: number;
}

export interface ImportLeadsResult {
  imported: number;
  skippedDuplicates: number;
  invalidRows: Array<{ row: number; email?: string; reason: string }>;
}
