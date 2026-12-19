import type { Queue } from "bull";
import { emailQueue, EmailJobPayload } from "../lib/queue";
import {
  CampaignRepository,
  campaignRepository,
} from "../repositories/campaign.repository";
import {
  Campaign,
  CampaignStatus,
  CreateCampaignInput,
  UpdateCampaignInput,
} from "../types/campaign.types";
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors";

export const ALLOWED_STATUS_TRANSITIONS: Record<
  CampaignStatus,
  CampaignStatus[]
> = {
  draft: ["queued", "paused"],
  queued: ["processing", "paused", "failed"],
  processing: ["completed", "paused", "failed"],
  paused: ["queued", "processing", "draft"],
  failed: ["queued", "draft"],
  completed: [],
};

export function assertValidStatusTransition(
  currentStatus: string,
  nextStatus: CampaignStatus
): void {
  if (currentStatus === nextStatus) {
    return;
  }

  const allowed =
    ALLOWED_STATUS_TRANSITIONS[currentStatus as CampaignStatus] ?? [];
  if (!allowed.includes(nextStatus)) {
    throw new BadRequestError(
      `Invalid campaign status transition from "${currentStatus}" to "${nextStatus}"`
    );
  }
}

export interface LaunchCampaignResult {
  campaignId: string;
  status: "queued";
  totalRecipients: number;
  enqueuedCount: number;
  failedEnqueueCount: number;
  failedLeadIds: string[];
}

export class CampaignService {
  constructor(
    private repository: CampaignRepository,
    private queue: Pick<Queue<EmailJobPayload>, "add"> = emailQueue
  ) {}

  async createCampaign(data: CreateCampaignInput): Promise<Campaign> {
    return await this.repository.create(data);
  }

  async getAllCampaigns(
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ campaigns: Campaign[]; total: number }> {
    return await this.repository.findAll(userId, page, limit);
  }

  async getCampaignById(id: string, userId: string): Promise<Campaign> {
    const campaign = await this.repository.findById(id);
    if (!campaign) {
      throw new NotFoundError("Campaign not found");
    }
    if (campaign.userId !== userId) {
      throw new ForbiddenError("You do not have access to this campaign");
    }
    return campaign;
  }

  async updateCampaign(
    id: string,
    userId: string,
    data: UpdateCampaignInput
  ): Promise<Campaign> {
    const existing = await this.getCampaignById(id, userId);

    if (data.status !== undefined) {
      assertValidStatusTransition(existing.status, data.status);
    }

    return await this.repository.update(id, data);
  }

  async updateCampaignStatus(
    id: string,
    userId: string,
    nextStatus: CampaignStatus
  ): Promise<Campaign> {
    const existing = await this.getCampaignById(id, userId);
    assertValidStatusTransition(existing.status, nextStatus);
    return await this.repository.update(id, { status: nextStatus });
  }

  async pauseCampaign(id: string, userId: string): Promise<Campaign> {
    return await this.updateCampaignStatus(id, userId, "paused");
  }

  async resumeCampaign(id: string, userId: string): Promise<Campaign> {
    const existing = await this.getCampaignById(id, userId);
    if (existing.status !== "paused") {
      throw new BadRequestError("Only paused campaigns can be resumed");
    }
    return await this.repository.update(id, { status: "queued" });
  }

  async launchCampaign(
    id: string,
    userId: string
  ): Promise<LaunchCampaignResult> {
    const campaign = await this.getCampaignById(id, userId);

    if (campaign.status === "queued" || campaign.status === "processing") {
      throw new ConflictError(
        `Campaign is already ${campaign.status} and cannot be launched again`
      );
    }

    if (campaign.status === "completed") {
      throw new BadRequestError("Completed campaigns cannot be launched");
    }

    const recipients = await this.repository.findEligibleRecipients(id, userId);
    if (recipients.length === 0) {
      throw new BadRequestError(
        "Campaign has no eligible recipients to send"
      );
    }

    const enqueueResults = await Promise.allSettled(
      recipients.map((lead) => {
        const normalizedEmail = lead.email.trim().toLowerCase();
        return this.queue.add(
          {
            email: normalizedEmail,
            campaignId: campaign.id,
            subject: campaign.subject,
            body: campaign.body,
            leadId: lead.id,
          },
          {
            jobId: `${campaign.id}:${normalizedEmail}`,
            attempts: 3,
            backoff: { type: "custom" },
          }
        );
      })
    );

    const failedLeadIds: string[] = [];
    let enqueuedCount = 0;

    enqueueResults.forEach((result, index) => {
      if (result.status === "fulfilled") {
        enqueuedCount += 1;
      } else {
        failedLeadIds.push(recipients[index].id);
      }
    });

    if (enqueuedCount === 0) {
      await this.repository.update(campaign.id, { status: "failed" });
      throw new AppError(
        "Failed to enqueue campaign email jobs to Redis",
        503
      );
    }

    await this.repository.update(campaign.id, { status: "queued" });

    return {
      campaignId: campaign.id,
      status: "queued",
      totalRecipients: recipients.length,
      enqueuedCount,
      failedEnqueueCount: failedLeadIds.length,
      failedLeadIds,
    };
  }

  async getCampaignStats(id: string, userId: string) {
    await this.getCampaignById(id, userId);
    return await this.repository.getStats(id);
  }

  async deleteCampaign(id: string, userId: string): Promise<Campaign> {
    await this.getCampaignById(id, userId);
    return await this.repository.delete(id);
  }
}

export const campaignService = new CampaignService(campaignRepository);
