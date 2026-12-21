export type CampaignStatus =
  | 'draft'
  | 'active'
  | 'queued'
  | 'processing'
  | 'paused'
  | 'completed'
  | 'failed';

export type EmailActivityStatus = 'sent' | 'pending' | 'processing' | 'failed';

export interface DashboardStats {
  totalCampaigns: number;
  activeCampaigns: number;
  completedCampaigns: number;
  totalLeads: number;
  emailsSent: number;
  deliveredEmails: number;
  openRate: number;
  replyRate: number;
  pendingEmails: number;
  failedEmails: number;
}

export interface CampaignPerformanceSummary {
  deliveryRate: number;
  completionRate: number;
  bounceOrFailureRate: number;
  totalQueued: number;
  sentCount: number;
  pendingCount: number;
  failedCount: number;
}

export interface ActivitySeriesPoint {
  date: string;
  sent: number;
  delivered: number;
  failed: number;
}

export interface RecentCampaign {
  id: string;
  name: string;
  subject: string;
  status: CampaignStatus;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  updatedAt: string;
}

export interface EmailActivityItem {
  id: string;
  recipientEmail: string;
  recipientName: string;
  campaignName: string;
  status: EmailActivityStatus;
  timestamp: string;
}

export interface FailedJobSummaryItem {
  id: string;
  jobId: string;
  campaignName: string;
  recipientEmail: string;
  errorMessage: string;
  attempts: number;
  maxAttempts: number;
  inDeadLetterQueue: boolean;
  failedAt: string;
}

export interface DashboardData {
  stats: DashboardStats;
  performance: CampaignPerformanceSummary;
  activitySeries: ActivitySeriesPoint[];
  recentCampaigns: RecentCampaign[];
  recentActivity: EmailActivityItem[];
  failedJobs: FailedJobSummaryItem[];
  isMockData: boolean;
}
