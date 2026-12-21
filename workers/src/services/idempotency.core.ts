const DEFAULT_STALE_PROCESSING_MS = 5 * 60 * 1000;

export type ClaimSkipReason =
  | "already_sent"
  | "already_processing"
  | "reclaimed_by_other_worker"
  | "already_reclaimed";

export type ClaimResult =
  | { claimed: true }
  | { claimed: false; reason: ClaimSkipReason };

export interface ClaimEmailDeliveryInput {
  idempotencyKey: string;
  campaignId: string;
  email: string;
  staleAfterMs?: number;
}

interface DeliveryRecord {
  status: string;
  updatedAt: Date;
}

export interface DeliveryStore {
  create(args: { data: Record<string, unknown> }): Promise<unknown>;
  findUnique(args: { where: { idempotencyKey: string } }): Promise<DeliveryRecord | null>;
  updateMany(args: { where: Record<string, unknown>; data: Record<string, unknown> }): Promise<{ count: number }>;
  update(args: { where: { idempotencyKey: string }; data: Record<string, unknown> }): Promise<unknown>;
}

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export class EmailDeliveryIdempotencyService {
  private readonly deliveries: DeliveryStore;

  constructor(deliveries: DeliveryStore) {
    this.deliveries = deliveries;
  }

  async claim({ idempotencyKey, campaignId, email, staleAfterMs = DEFAULT_STALE_PROCESSING_MS }: ClaimEmailDeliveryInput): Promise<ClaimResult> {
    try {
      await this.deliveries.create({ data: { idempotencyKey, campaignId, email, status: "processing" } });
      return { claimed: true };
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error;

      const existing = await this.deliveries.findUnique({ where: { idempotencyKey } });
      if (!existing) return { claimed: false, reason: "already_reclaimed" };
      if (existing.status === "sent" || existing.status === "accepted") {
        return { claimed: false, reason: "already_sent" };
      }

      if (existing.status === "processing") {
        const ageMs = Date.now() - existing.updatedAt.getTime();
        if (ageMs < staleAfterMs) return { claimed: false, reason: "already_processing" };
        const reclaimed = await this.deliveries.updateMany({
          where: { idempotencyKey, status: "processing", updatedAt: existing.updatedAt },
          data: { status: "processing", updatedAt: new Date() },
        });
        return reclaimed.count === 1
          ? { claimed: true }
          : { claimed: false, reason: "reclaimed_by_other_worker" };
      }

      if (existing.status === "failed") {
        const retried = await this.deliveries.updateMany({
          where: { idempotencyKey, status: "failed" },
          data: { status: "processing", updatedAt: new Date() },
        });
        return retried.count === 1
          ? { claimed: true }
          : { claimed: false, reason: "already_reclaimed" };
      }

      return { claimed: false, reason: "already_processing" };
    }
  }

  async markSent(idempotencyKey: string, providerMessageId?: string): Promise<void> {
    await this.deliveries.update({
      where: { idempotencyKey },
      data: { status: "sent", sentAt: new Date(), ...(providerMessageId ? { providerMessageId } : {}) },
    });
  }

  async markAccepted(idempotencyKey: string, providerMessageId: string): Promise<void> {
    await this.deliveries.update({
      where: { idempotencyKey },
      data: { status: "accepted", acceptedAt: new Date(), providerMessageId },
    });
  }

  async markFailed(idempotencyKey: string): Promise<void> {
    await this.deliveries.updateMany({ where: { idempotencyKey, status: "processing" }, data: { status: "failed" } });
  }

  async markSuppressed(idempotencyKey: string): Promise<void> {
    await this.deliveries.updateMany({ where: { idempotencyKey, status: "processing" }, data: { status: "suppressed" } });
  }
}
