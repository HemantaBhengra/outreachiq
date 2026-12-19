import { Prisma } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";

const DEFAULT_STALE_PROCESSING_MS = 5 * 60 * 1000; // 5 minutes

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

function isPrismaUniqueConstraintError(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002"
  );
}

/**
 * Atomically claims an email delivery slot using the database unique constraint
 * on `idempotencyKey`. Never relies on findUnique-then-create for race safety.
 */
export async function claimEmailDelivery({
  idempotencyKey,
  campaignId,
  email,
  staleAfterMs = DEFAULT_STALE_PROCESSING_MS,
}: ClaimEmailDeliveryInput): Promise<ClaimResult> {
  try {
    await prisma.emailDelivery.create({
      data: {
        idempotencyKey,
        campaignId,
        email,
        status: "processing",
      },
    });
    return { claimed: true };
  } catch (error) {
    if (!isPrismaUniqueConstraintError(error)) {
      throw error;
    }

    const existing = await prisma.emailDelivery.findUnique({
      where: { idempotencyKey },
    });

    // Edge case: record was deleted between create() and findUnique()
    if (!existing) {
      return { claimed: false, reason: "already_reclaimed" };
    }

    if (existing.status === "sent") {
      return { claimed: false, reason: "already_sent" };
    }

    if (existing.status === "processing") {
      const ageMs = Date.now() - existing.updatedAt.getTime();
      if (ageMs < staleAfterMs) {
        return { claimed: false, reason: "already_processing" };
      }

      // Stale processing record (likely crashed worker): atomically reclaim
      const reclaimed = await prisma.emailDelivery.updateMany({
        where: {
          idempotencyKey,
          status: "processing",
          updatedAt: existing.updatedAt,
        },
        data: {
          status: "processing",
          updatedAt: new Date(),
        },
      });

      if (reclaimed.count === 1) {
        return { claimed: true };
      }
      return { claimed: false, reason: "reclaimed_by_other_worker" };
    }

    if (existing.status === "failed") {
      const retried = await prisma.emailDelivery.updateMany({
        where: {
          idempotencyKey,
          status: "failed",
        },
        data: {
          status: "processing",
          updatedAt: new Date(),
        },
      });

      if (retried.count === 1) {
        return { claimed: true };
      }
      return { claimed: false, reason: "already_reclaimed" };
    }

    return { claimed: false, reason: "already_processing" };
  }
}

export async function markEmailSent(idempotencyKey: string): Promise<void> {
  await prisma.emailDelivery.update({
    where: { idempotencyKey },
    data: {
      status: "sent",
      sentAt: new Date(),
    },
  });
}

export async function markEmailFailed(idempotencyKey: string): Promise<void> {
  await prisma.emailDelivery.updateMany({
    where: {
      idempotencyKey,
      status: "processing",
    },
    data: {
      status: "failed",
    },
  });
}
