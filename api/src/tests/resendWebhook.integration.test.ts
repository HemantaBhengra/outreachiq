import { createHmac, randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { app } from "../app";
import { prisma } from "../lib/prisma";

const signingKey = Buffer.from("test-resend-webhook-secret");
const webhookSecret = `whsec_${signingKey.toString("base64")}`;

function signedHeaders(body: string, eventId: string, timestamp = Math.floor(Date.now() / 1000)) {
  const signature = createHmac("sha256", signingKey)
    .update(`${eventId}.${timestamp}.`)
    .update(body)
    .digest("base64");
  return {
    "svix-id": eventId,
    "svix-timestamp": String(timestamp),
    "svix-signature": `v1,${signature}`,
  };
}

describe("Resend webhook integration", () => {
  let providerMessageId: string;
  let email: string;
  let deliveryKey: string;
  const eventIds: string[] = [];
  const deliveryKeys: string[] = [];
  const emails: string[] = [];

  beforeEach(async () => {
    providerMessageId = `resend-${randomUUID()}`;
    email = `webhook-${randomUUID()}@example.com`;
    deliveryKey = `webhook-test-${randomUUID()}`;
    deliveryKeys.push(deliveryKey);
    emails.push(email);
    process.env.RESEND_WEBHOOK_SECRET = webhookSecret;
    await prisma.emailDelivery.create({
      data: {
        idempotencyKey: deliveryKey,
        providerMessageId,
        email,
        status: "accepted",
        acceptedAt: new Date(),
      },
    });
  });

  afterAll(async () => {
    await prisma.emailEvent.deleteMany({ where: { providerEventId: { in: eventIds } } });
    await prisma.emailDelivery.deleteMany({ where: { idempotencyKey: { in: deliveryKeys } } });
    await prisma.suppressionList.deleteMany({ where: { email: { in: emails } } });
  });

  function event(type: string) {
    return JSON.stringify({
      type,
      created_at: new Date().toISOString(),
      data: { email_id: providerMessageId, to: [email], from: "sender@example.com" },
    });
  }

  it("persists a verified delivery event and updates delivery status", async () => {
    const eventId = `msg_${randomUUID()}`;
    eventIds.push(eventId);
    const body = event("email.delivered");
    const response = await request(app)
      .post("/webhooks/resend")
      .set("Content-Type", "application/json")
      .set(signedHeaders(body, eventId))
      .send(body);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ received: true, duplicate: false, ignored: false });
    await expect(prisma.emailDelivery.findUnique({ where: { idempotencyKey: deliveryKey } }))
      .resolves.toMatchObject({ status: "delivered" });
    await expect(prisma.emailEvent.findUnique({ where: { providerEventId: eventId } }))
      .resolves.toMatchObject({ type: "email.delivered", email });
  });

  it("acknowledges a replay without applying the event twice", async () => {
    const eventId = `msg_${randomUUID()}`;
    eventIds.push(eventId);
    const body = event("email.delivered");
    const headers = signedHeaders(body, eventId);
    const first = await request(app).post("/webhooks/resend").set("Content-Type", "application/json").set(headers).send(body);
    const replay = await request(app).post("/webhooks/resend").set("Content-Type", "application/json").set(headers).send(body);

    expect(first.status).toBe(200);
    expect(replay.status).toBe(200);
    expect(replay.body.duplicate).toBe(true);
    expect(await prisma.emailEvent.count({ where: { providerEventId: eventId } })).toBe(1);
  });

  it("rejects invalid and stale signatures without persisting events", async () => {
    const eventId = `msg_${randomUUID()}`;
    eventIds.push(eventId);
    const body = event("email.delivered");
    const invalid = await request(app)
      .post("/webhooks/resend")
      .set("Content-Type", "application/json")
      .set({ ...signedHeaders(body, eventId), "svix-signature": "v1,invalid" })
      .send(body);
    const stale = await request(app)
      .post("/webhooks/resend")
      .set("Content-Type", "application/json")
      .set(signedHeaders(body, eventId, Math.floor(Date.now() / 1000) - 600))
      .send(body);

    expect(invalid.status).toBe(401);
    expect(stale.status).toBe(401);
    expect(await prisma.emailEvent.count({ where: { providerEventId: eventId } })).toBe(0);
  });

  it("records a bounce and suppresses the recipient", async () => {
    const eventId = `msg_${randomUUID()}`;
    eventIds.push(eventId);
    const body = event("email.bounced");
    const response = await request(app)
      .post("/webhooks/resend")
      .set("Content-Type", "application/json")
      .set(signedHeaders(body, eventId))
      .send(body);

    expect(response.status).toBe(200);
    expect(await prisma.suppressionList.findUnique({ where: { email } }))
      .toMatchObject({ reason: "hard_bounce", source: "resend_webhook" });
    expect(await prisma.emailDelivery.findUnique({ where: { idempotencyKey: deliveryKey } }))
      .toMatchObject({ status: "bounced" });
  });
});
