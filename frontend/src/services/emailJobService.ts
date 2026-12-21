import { api } from './api';

export type EmailJobStatus = 'waiting' | 'active' | 'delayed' | 'completed' | 'failed';

export interface EmailJobRecord {
  id: string;
  campaignId: string;
  campaignName: string;
  recipientEmail: string;
  status: EmailJobStatus;
  attempts: number;
  maxAttempts: number;
  createdAt: string;
  processedAt: string | null;
  failedAt: string | null;
  errorMessage: string | null;
}

export interface DeadLetterRecord {
  id: string;
  originalJobId: string | null;
  campaignId: string;
  campaignName: string;
  recipientEmail: string;
  errorMessage: string;
  failedAt: string;
  attempts: number;
}

async function fetchList<T>(path: string): Promise<T[]> {
  const { data } = await api.get<{ jobs: T[] }>(path);
  return data.jobs;
}

export const emailJobService = {
  getAll: () => fetchList<EmailJobRecord>('/email-jobs'),
  getRetries: () => fetchList<EmailJobRecord>('/email-jobs/retries'),
  getDeadLetters: () => fetchList<DeadLetterRecord>('/email-jobs/dlq'),
  retry: async (id: string) => {
    await api.post(`/email-jobs/${encodeURIComponent(id)}/retry`);
  },
  recover: async (id: string) => {
    await api.post(`/email-jobs/dlq/${encodeURIComponent(id)}/recover`);
  },
};
