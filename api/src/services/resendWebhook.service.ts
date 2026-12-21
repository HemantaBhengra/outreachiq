import { createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "../lib/prisma";
import { BadRequestError, ServiceUnavailableError, UnauthorizedError } from "../utils/errors";

const MAX_TIMESTAMP_AGE_SECONDS = 5 * 60;
const statusUpdates: Record<string, string | undefined> = {
  "email.sent": "accepted",
  "email.delivered": "delivered",
  "email.delivery_delayed": "delayed",
  "email.bounced": "bounced",
  "email.complained": "complained",
  "email.failed": "failed",
  "email.suppressed": "suppressed",
};

type ResendEvent = {
  type: string;
  created_at: string;
  data: {
    email_id?: string;
    to?: string[];
    [key: string]: unknown;
  };
};

function verifySignature(rawBody: Buffer, headers: Record<string, string | string[] | undefined>) {
  const secret = process.env.RESEND_WEBHOOK_SECRET;
  if (!secret) throw new ServiceUnavailableError("Webhook verification is not configured");

  const id = headers["svix-id"];
  const timestamp = headers["svix-timestamp"];
  const signatures = headers["svix-signature"];
  if (typeof id !== "string" || typeof timestamp !== "string" || typeof signatures !== "string") {
    throw new UnauthorizedError("Invalid webhook signature");
  }

  const timestampSeconds = Number(timestamp);
  if (!Number.isInteger(timestampSeconds) || Math.abs(Date.now() / 1000 - timestampSeconds) > MAX_TIMESTAMP_AGE_SECONDS) {
    throw new UnauthorizedError("Invalid webhook signature");
  }

  const encodedSecret = secret.startsWith("whsec_") ? secret.slice(6) : secret;
  let key: Buffer;
  try {
    key = Buffer.from(encodedSecret, "base64");
  } catch {
    throw new ServiceUnavailableError("Webhook verification is not configured");
  }
  if (key.length === 0) throw new ServiceUnavailableError("Webhook verification is not configured");

  const expected = createHmac("sha256", key)
    .update(`${id}.${timestamp}.`)
    .update(rawBody)
    .digest();
  const valid = signatures.split(" ").some((item) => {
    const [version, value] = item.split(",", 2);
    if (version !== "v1" || !value) return false;
    try {
      const received = Buffer.from(value, "base64");
      return received.length === expected.length && timingSafeEqual(received, expected);
    } catch {
      return false;
    }
  });
  if (!valid) throw new UnauthorizedError("Invalid webhook signature");

  return id;
}

function parseEvent(rawBody: Buffer): ResendEvent {
  let value: unknown;
  try {
    value = JSON.parse(rawBody.toString("utf8"));
  } catch {
    throw new BadRequestError("Invalid webhook payload");
  }
  if (
    !value || typeof value !== "object" ||
    typeof (value as ResendEvent).type !== "string" ||
    typeof (value as ResendEvent).created_at !== "string" ||
    !Number.isFinite(Date.parse((value as ResendEvent).created_at)) ||
    !(value as ResendEvent).data || typeof (value as ResendEvent).data !== "object"
  ) throw new BadRequestError("Invalid webhook payload");

  return value as ResendEvent;
}

export async function processResendWebhook(
  rawBody: Buffer,
  headers: Record<string, string | string[] | undefined>
): Promise<{ duplicate: boolean; ignored: boolean }> {
  const providerEventId = verifySignature(rawBody, headers);
  const event = parseEvent(rawBody);
  if (!(event.type in statusUpdates) && !["email.opened", "email.clicked"].includes(event.type)) {
    return { duplicate: false, ignored: true };
  }

  const providerMessageId = event.data.email_id;
  const email = event.data.to?.[0]?.trim().toLowerCase();
  if (!providerMessageId || !email || !email.includes("@")) {
    throw new BadRequestError("Webhook payload is missing email details");
  }

  try {
    await prisma.$transaction(async (tx) => {
      const delivery = await tx.emailDelivery.findUnique({ where: { providerMessageId } });
      await tx.emailEvent.create({
        data: {
          providerEventId,
          deliveryId: delivery?.id,
          email,
          type: event.type,
          payload: JSON.parse(rawBody.toString("utf8")),
          occurredAt: new Date(event.created_at),
        },
      });

      if (delivery) {
        const nextStatus = statusUpdates[event.type];
        if (nextStatus === "accepted") {
          await tx.emailDelivery.updateMany({
            where: { id: delivery.id, status: { in: ["pending", "processing"] } },
            data: { status: nextStatus },
          });
        } else if (nextStatus === "delayed") {
          await tx.emailDelivery.updateMany({
            where: { id: delivery.id, status: { in: ["accepted", "delayed"] } },
            data: { status: nextStatus },
          });
        } else if (nextStatus === "delivered") {
          await tx.emailDelivery.updateMany({
            where: { id: delivery.id, status: { notIn: ["bounced", "complained", "failed", "suppressed"] } },
            data: { status: nextStatus, sentAt: delivery.sentAt ?? new Date(event.created_at) },
          });
        } else if (["bounced", "complained", "suppressed"].includes(nextStatus ?? "")) {
          // A complaint can arrive after provider delivery; preserve it as the more
          // actionable terminal state and prevent later delivery events from regressing it.
          await tx.emailDelivery.updateMany({
            where: { id: delivery.id, status: { notIn: ["complained", "bounced", "suppressed"] } },
            data: { status: nextStatus },
          });
        } else if (nextStatus) {
          await tx.emailDelivery.updateMany({
            where: { id: delivery.id, status: { notIn: ["delivered", "bounced", "complained", "failed", "suppressed"] } },
            data: { status: nextStatus },
          });
        }
      }

      if (["email.bounced", "email.complained", "email.suppressed"].includes(event.type)) {
        await tx.suppressionList.upsert({
          where: { email },
          create: {
            email,
            reason: event.type === "email.bounced" ? "hard_bounce" : event.type === "email.complained" ? "complaint" : "provider_suppressed",
            source: "resend_webhook",
          },
          update: {},
        });
      }
    });
    return { duplicate: false, ignored: false };
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
      return { duplicate: true, ignored: false };
    }
    throw error;
  }
}
