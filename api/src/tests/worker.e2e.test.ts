import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { app } from "../app";
import { prisma } from "../lib/prisma";
import { getIntegrationAuthHeader } from "./helpers/auth";

describe("Campaign to Bull worker end-to-end flow", () => {
  const suffix = randomUUID();
  const email = `e2e-${suffix}@example.com`;
  const failureEmail = `e2e-failure-${suffix}@example.com`;
  const campaignName = `E2E ${suffix}`;
  let authorization: string;
  let userId: string;
  let campaignId: string;
  let workerQueue: typeof import("../../../workers/src/lib/queue").emailQueue;
  let failedEmailsQueue: typeof import("../../../workers/src/lib/queue").failedEmailsQueue;
  let workerPrisma: typeof import("../../../workers/src/lib/prisma").prisma;

  beforeAll(async () => {
    // Ensure this test never calls the live email provider.
    process.env.EMAIL_PROVIDER = "simulated";
    process.env.EMAIL_WORKER_CONCURRENCY = "1";
    authorization = await getIntegrationAuthHeader(`e2e-${suffix}@outreachiq.test`);
    const profile = await request(app).get("/auth/me").set("Authorization", authorization);
    userId = profile.body.user.id;

    const campaign = await prisma.campaign.create({
      data: { name: campaignName, subject: "E2E delivery", body: "Test message", userId, status: "draft" },
    });
    campaignId = campaign.id;
    await prisma.lead.create({
      data: {
        email,
        name: "E2E Recipient",
        company: "OutreachIQ Test",
        userId,
        campaignId,
        consentAt: new Date(),
        consentSource: "integration test fixture",
      },
    });

    const queueModule = await import("../../../workers/src/lib/queue");
    workerQueue = queueModule.emailQueue;
    failedEmailsQueue = queueModule.failedEmailsQueue;
    workerPrisma = (await import("../../../workers/src/lib/prisma")).prisma;
    await import("../../../workers/src/workers/emailWorker");
  }, 20_000);

  afterAll(async () => {
    if (workerQueue) {
      const jobs = await workerQueue.getJobs(["waiting", "active", "completed", "failed", "delayed"]);
      for (const job of jobs) {
        if (String(job.data?.campaignId ?? "").includes(campaignId ?? "__none__")) {
          await job.remove().catch(() => undefined);
        }
      }
      await workerQueue.close();
    }
    if (failedEmailsQueue) {
      const jobs = await failedEmailsQueue.getJobs(["waiting", "active", "completed", "failed", "delayed"]);
      for (const job of jobs) {
        if (job.data?.email === failureEmail) {
          await job.remove().catch(() => undefined);
        }
      }
      await failedEmailsQueue.close();
    }
    if (workerPrisma) await workerPrisma.$disconnect();
    if (campaignId) {
      await prisma.emailEvent.deleteMany({ where: { email: { in: [email, failureEmail] } } });
      await prisma.emailDelivery.deleteMany({ where: { campaignId } });
      await prisma.lead.deleteMany({ where: { email: { in: [email, failureEmail] } } });
      await prisma.campaign.deleteMany({ where: { id: campaignId } });
    }
  }, 20_000);

  it("launches through the API, processes via Bull, and persists one idempotent delivery", async () => {
    const launch = await request(app)
      .post(`/campaigns/${campaignId}/launch`)
      .set("Authorization", authorization);
    expect(launch.status).toBe(202);
    expect(launch.body).toMatchObject({ enqueuedCount: 1, failedEnqueueCount: 0 });

    const duplicateLaunch = await request(app)
      .post(`/campaigns/${campaignId}/launch`)
      .set("Authorization", authorization);
    expect(duplicateLaunch.status).toBe(409);

    const job = await workerQueue.getJob(`${campaignId}:${email}`);
    assert.ok(job, "campaign email job should exist in Redis");
    const firstResult = await job.finished();
    expect(firstResult).toMatchObject({ success: true, email });

    const duplicateJob = await workerQueue.add({
      email,
      campaignId,
      subject: "E2E delivery",
      body: "Test message",
    }, { jobId: `duplicate-${suffix}`, attempts: 1 });
    const duplicateResult = await duplicateJob.finished();
    expect(duplicateResult).toMatchObject({ skipped: true, reason: "already_sent" });

    const deliveries = await prisma.emailDelivery.findMany({ where: { campaignId, email } });
    expect(deliveries).toHaveLength(1);
    expect(deliveries[0].status).toBe("sent");
  }, 20_000);

  it("moves an exhausted worker job to the DLQ", async () => {
    const failedJobId = `e2e-failure-${suffix}`;
    const job = await workerQueue.add({
      email: failureEmail,
      campaignId,
      subject: "Intentional test failure",
      body: "Test message",
      forceFailure: true,
    }, { jobId: failedJobId, attempts: 1, backoff: { type: "custom" } });

    await expect(job.finished()).rejects.toThrow("Simulated email delivery failure");

    let recoveredJob: Awaited<ReturnType<typeof failedEmailsQueue.getJobs>>[number] | undefined;
    for (let attempt = 0; attempt < 30 && !recoveredJob; attempt += 1) {
      const jobs = await failedEmailsQueue.getJobs(["waiting"]);
      recoveredJob = jobs.find((entry) => entry.data.originalJobId === failedJobId);
      if (!recoveredJob) await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(recoveredJob?.data).toMatchObject({ originalJobId: failedJobId, email: failureEmail });
    await expect(prisma.emailDelivery.findFirst({ where: { campaignId, email: failureEmail } }))
      .resolves.toMatchObject({ status: "failed" });

    // Recovery follows the production script's enqueue-then-remove ordering.
    const retry = await workerQueue.add(recoveredJob!.data);
    await recoveredJob!.remove();
    await expect(retry.finished()).resolves.toMatchObject({ success: true, email: failureEmail });
    await expect(prisma.emailDelivery.findFirst({ where: { campaignId, email: failureEmail } }))
      .resolves.toMatchObject({ status: "sent" });
  }, 20_000);
});
