import { JobStatus } from "bull";
import { Request, Response } from "express";
import { emailQueue, failedEmailsQueue } from "../lib/queue";
import { prisma } from "../lib/prisma";
import { BadRequestError, NotFoundError } from "../utils/errors";
import { asyncHandler } from "../utils/asyncHandler";

const queueStates: JobStatus[] = ["waiting", "active", "delayed", "completed", "failed"];

async function formatOwnedJobs(userId: string, statuses: JobStatus[]) {
  const jobs = await emailQueue.getJobs(statuses, 0, 499, true);
  const campaignIds = [...new Set(jobs.map((job) => job.data.campaignId).filter(Boolean))];
  const campaigns = await prisma.campaign.findMany({
    where: { userId, id: { in: campaignIds } },
    select: { id: true, name: true },
  });
  const ownedCampaignNames = new Map(campaigns.map((campaign) => [campaign.id, campaign.name]));
  return await Promise.all(jobs
    .filter((job) => ownedCampaignNames.has(job.data.campaignId))
    .map(async (job) => {
      const state = await job.getState();
      return {
        id: String(job.id),
        campaignId: job.data.campaignId,
        campaignName: ownedCampaignNames.get(job.data.campaignId) ?? "",
        recipientEmail: job.data.email,
        status: state === "stuck" ? "failed" : state,
        attempts: job.attemptsMade,
        maxAttempts: job.opts.attempts ?? 1,
        createdAt: new Date(job.timestamp).toISOString(),
        processedAt: job.processedOn ? new Date(job.processedOn).toISOString() : null,
        failedAt: job.finishedOn && job.failedReason ? new Date(job.finishedOn).toISOString() : null,
        errorMessage: job.failedReason ?? null,
      };
    }));
}

export const emailJobsController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const jobs = await formatOwnedJobs(req.userId as string, queueStates);
    const status = typeof req.query.status === "string" ? req.query.status : undefined;
    const filtered = status ? jobs.filter((job) => job.status === status) : jobs;
    res.status(200).json({ jobs: filtered.slice(0, 100), total: filtered.length });
  }),

  retries: asyncHandler(async (req: Request, res: Response) => {
    const jobs = await formatOwnedJobs(req.userId as string, ["delayed", "failed"]);
    res.status(200).json({ jobs: jobs.slice(0, 100), total: jobs.length });
  }),

  deadLetterQueue: asyncHandler(async (req: Request, res: Response) => {
    const rawJobs = await failedEmailsQueue.getJobs(["waiting"], 0, 499, true);
    const campaignIds = [...new Set(rawJobs.map((job) => job.data.campaignId).filter(Boolean))];
    const campaigns = await prisma.campaign.findMany({
      where: { userId: req.userId as string, id: { in: campaignIds } },
      select: { id: true, name: true },
    });
    const names = new Map(campaigns.map((campaign) => [campaign.id, campaign.name]));
    const jobs = rawJobs.filter((job) => names.has(job.data.campaignId)).map((job) => ({
      id: String(job.id),
      originalJobId: job.data.originalJobId ?? null,
      campaignId: job.data.campaignId,
      campaignName: names.get(job.data.campaignId) ?? "",
      recipientEmail: job.data.email,
      errorMessage: job.data.error ?? "Delivery failed after retry attempts.",
      failedAt: job.data.failedAt ?? new Date(job.timestamp).toISOString(),
      attempts: job.attemptsMade,
    }));
    res.status(200).json({ jobs: jobs.slice(0, 100), total: jobs.length });
  }),

  retry: asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const job = await emailQueue.getJob(id);
    if (!job) throw new NotFoundError("Email job not found");
    const campaign = await prisma.campaign.findFirst({
      where: { id: job.data.campaignId, userId: req.userId as string },
      select: { id: true },
    });
    if (!campaign) throw new NotFoundError("Email job not found");
    if ((await job.getState()) !== "failed") {
      throw new BadRequestError("Only failed jobs can be manually retried");
    }
    await job.retry();
    res.status(202).json({ jobId: id, status: "retrying" });
  }),

  recoverDeadLetter: asyncHandler(async (req: Request, res: Response) => {
    const id = req.params.id as string;
    const job = await failedEmailsQueue.getJob(id);
    if (!job) throw new NotFoundError("Dead letter job not found");
    const campaign = await prisma.campaign.findFirst({
      where: { id: job.data.campaignId, userId: req.userId as string },
      select: { id: true },
    });
    if (!campaign) throw new NotFoundError("Dead letter job not found");
    await emailQueue.add({
      email: job.data.email,
      campaignId: job.data.campaignId,
      subject: job.data.subject,
      body: job.data.body,
      leadId: job.data.leadId,
    });
    await job.remove();
    res.status(202).json({ jobId: id, status: "requeued" });
  }),
};
