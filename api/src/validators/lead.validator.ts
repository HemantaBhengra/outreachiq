import { z } from "zod";

export const leadStatusEnum = z.enum([
  "pending",
  "sent",
  "failed",
  "contacted",
  "replied",
]);

const consentFields = {
  consentAt: z.iso.datetime().nullable().optional(),
  consentSource: z.string().trim().min(1).max(200).nullable().optional(),
};

function validateConsentPair(
  value: { consentAt?: string | null; consentSource?: string | null },
  context: z.RefinementCtx
) {
  const hasConsentTime = Boolean(value.consentAt);
  const hasConsentSource = Boolean(value.consentSource);
  const consentWasProvided =
    value.consentAt !== undefined || value.consentSource !== undefined;
  if (consentWasProvided && hasConsentTime !== hasConsentSource) {
    context.addIssue({
      code: "custom",
      message: "Consent time and source must be provided together",
      path: [hasConsentTime ? "consentSource" : "consentAt"],
    });
  }
}

export const createLeadSchema = z.object({
  email: z.string().trim().email("Please enter a valid email"),
  name: z.string().trim().min(1, "Name is required"),
  company: z.string().trim().min(1, "Company is required"),
  campaignId: z.string().min(1).nullable().optional(),
  ...consentFields,
}).superRefine(validateConsentPair);

export const updateLeadSchema = z.object({
  email: z.string().trim().email("Please enter a valid email").optional(),
  name: z.string().trim().min(1, "Name is required").optional(),
  company: z.string().trim().min(1, "Company is required").optional(),
  campaignId: z.string().min(1).nullable().optional(),
  status: leadStatusEnum.optional(),
  ...consentFields,
}).superRefine(validateConsentPair);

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
