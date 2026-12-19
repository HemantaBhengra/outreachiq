export type CampaignStatus =
  | "draft"
  | "queued"
  | "processing"
  | "completed"
  | "paused"
  | "failed";

export interface Campaign {
  id: string;
  name: string;
  subject: string;
  body: string;
  userId: string;
  status: string;
  createdAt: Date;
  updatedAt?: Date;
}

export type CreateCampaignInput = Omit<
  Campaign,
  "id" | "createdAt" | "updatedAt" | "status"
>;

export interface UpdateCampaignInput {
  name?: string;
  subject?: string;
  body?: string;
  status?: CampaignStatus;
}
