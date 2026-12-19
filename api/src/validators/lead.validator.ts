import { z } from "zod";

export const leadStatusEnum = z.enum([
  "pending",
  "sent",
  "failed",
  "contacted",
  "replied",
]);

export const createLeadSchema = z.object({
  email: z.string().trim().email("Please enter a valid email"),
  name: z.string().trim().min(1, "Name is required"),
  company: z.string().trim().min(1, "Company is required"),
  campaignId: z.string().min(1).nullable().optional(),
});

export const updateLeadSchema = z.object({
  email: z.string().trim().email("Please enter a valid email").optional(),
  name: z.string().trim().min(1, "Name is required").optional(),
  company: z.string().trim().min(1, "Company is required").optional(),
  campaignId: z.string().min(1).nullable().optional(),
  status: leadStatusEnum.optional(),
});

export const importLeadsSchema = z.object({
  csv: z
    .string()
    .min(1, "CSV content is required")
    .max(1_000_000, "CSV payload exceeds 1MB limit"),
  campaignId: z.string().min(1).nullable().optional(),
});

export type CreateLeadDto = z.infer<typeof createLeadSchema>;
export type UpdateLeadDto = z.infer<typeof updateLeadSchema>;
export type ImportLeadsDto = z.infer<typeof importLeadsSchema>;
