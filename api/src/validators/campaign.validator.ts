import { z } from "zod";

export const campaignStatusEnum = z.enum([
  "draft",
  "queued",
  "processing",
  "completed",
  "paused",
  "failed",
]);

export const createCampaignSchema = z.object({
  name: z.string().min(1, "Name is required"),
  subject: z.string().min(1, "Subject is required"),
  body: z.string().min(1, "Body is required"),
});

export const updateCampaignSchema = z.object({
  name: z.string().min(1).optional(),
  subject: z.string().min(1).optional(),
  body: z.string().min(1).optional(),
  status: campaignStatusEnum.optional(),
});

export const updateCampaignStatusSchema = z.object({
  status: campaignStatusEnum,
});

export type CreateCampaignDto = z.infer<typeof createCampaignSchema>;
export type UpdateCampaignDto = z.infer<typeof updateCampaignSchema>;
export type UpdateCampaignStatusDto = z.infer<typeof updateCampaignStatusSchema>;
