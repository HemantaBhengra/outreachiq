import { prisma } from "../lib/prisma";
import {
  ClaimEmailDeliveryInput,
  DeliveryStore,
  EmailDeliveryIdempotencyService,
} from "./idempotency.core";

export { EmailDeliveryIdempotencyService } from "./idempotency.core";
export type { ClaimEmailDeliveryInput, ClaimResult, ClaimSkipReason } from "./idempotency.core";

const idempotencyService = new EmailDeliveryIdempotencyService(
  prisma.emailDelivery as unknown as DeliveryStore
);

export const claimEmailDelivery = (input: ClaimEmailDeliveryInput) => idempotencyService.claim(input);
export const markEmailSent = (idempotencyKey: string, providerMessageId?: string) => idempotencyService.markSent(idempotencyKey, providerMessageId);
export const markEmailAccepted = (idempotencyKey: string, providerMessageId: string) => idempotencyService.markAccepted(idempotencyKey, providerMessageId);
export const markEmailFailed = (idempotencyKey: string) => idempotencyService.markFailed(idempotencyKey);
export const markEmailSuppressed = (idempotencyKey: string) => idempotencyService.markSuppressed(idempotencyKey);
