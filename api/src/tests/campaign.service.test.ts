import { describe, expect, it, vi } from "vitest";
import type { CampaignRepository } from "../repositories/campaign.repository";
import {
  assertValidStatusTransition,
  CampaignService,
} from "../services/campaign.service";
import type { Campaign } from "../types/campaign.types";
import {
  AppError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors";

function makeCampaign(overrides: Partial<Campaign> = {}): Campaign {
  return {
    id: "cmp_1",
    name: "Q4 Outreach",
    subject: "Hello",
    body: "Body text",
    userId: "user_1",
    status: "draft",
    createdAt: new Date(),
    ...overrides,
  };
}

describe("CampaignService — Ownership & Lifecycle (Day 7)", () => {
  it("allows valid lifecycle transitions", () => {
    expect(() => assertValidStatusTransition("draft", "queued")).not.toThrow();
    expect(() =>
      assertValidStatusTransition("queued", "processing")
    ).not.toThrow();
    expect(() =>
      assertValidStatusTransition("processing", "completed")
    ).not.toThrow();
    expect(() =>
      assertValidStatusTransition("processing", "paused")
    ).not.toThrow();
    expect(() =>
      assertValidStatusTransition("paused", "queued")
    ).not.toThrow();
    expect(() =>
      assertValidStatusTransition("failed", "queued")
    ).not.toThrow();
  });

  it("rejects invalid lifecycle transitions with BadRequestError", () => {
    expect(() =>
      assertValidStatusTransition("draft", "completed")
    ).toThrow(BadRequestError);
    expect(() =>
      assertValidStatusTransition("completed", "draft")
    ).toThrow(BadRequestError);
    expect(() =>
      assertValidStatusTransition("completed", "processing")
    ).toThrow(BadRequestError);
  });

  it("throws NotFoundError when campaign does not exist", async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(null),
    } as unknown as CampaignRepository;
    const service = new CampaignService(repo);

    await expect(service.getCampaignById("missing", "user_1")).rejects.toThrow(
      NotFoundError
    );
  });

  it("throws ForbiddenError when user does not own campaign", async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(makeCampaign({ userId: "user_1" })),
    } as unknown as CampaignRepository;
    const service = new CampaignService(repo);

    await expect(service.getCampaignById("cmp_1", "user_2")).rejects.toThrow(
      ForbiddenError
    );
    await expect(
      service.updateCampaign("cmp_1", "user_2", { name: "Hacked" })
    ).rejects.toThrow(ForbiddenError);
    await expect(service.deleteCampaign("cmp_1", "user_2")).rejects.toThrow(
      ForbiddenError
    );
  });

  it("pauses an active/queued campaign and resumes a paused campaign", async () => {
    const queuedCampaign = makeCampaign({ status: "queued" });
    const pausedCampaign = makeCampaign({ status: "paused" });

    const repo = {
      findById: vi
        .fn()
        .mockResolvedValueOnce(queuedCampaign)
        .mockResolvedValueOnce(pausedCampaign),
      update: vi
        .fn()
        .mockResolvedValueOnce(pausedCampaign)
        .mockResolvedValueOnce(queuedCampaign),
    } as unknown as CampaignRepository;

    const service = new CampaignService(repo);

    const paused = await service.pauseCampaign("cmp_1", "user_1");
    expect(paused.status).toBe("paused");

    const resumed = await service.resumeCampaign("cmp_1", "user_1");
    expect(resumed.status).toBe("queued");
  });
});

describe("CampaignService — Launch & Execution (Day 9)", () => {
  it("enqueues eligible recipients with deterministic jobIds and marks campaign queued", async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(makeCampaign({ status: "draft" })),
      findEligibleRecipients: vi.fn().mockResolvedValue([
        { id: "lead_1", email: "Alice@Acme.io", name: "Alice", company: "Acme" },
        { id: "lead_2", email: "bob@northstar.dev", name: "Bob", company: "Northstar" },
      ]),
      update: vi.fn().mockResolvedValue(makeCampaign({ status: "queued" })),
    } as unknown as CampaignRepository;

    const queue = {
      add: vi.fn().mockResolvedValue({ id: "job_1" }),
    };

    const service = new CampaignService(repo, queue as never);
    const result = await service.launchCampaign("cmp_1", "user_1");

    expect(result).toEqual({
      campaignId: "cmp_1",
      status: "queued",
      totalRecipients: 2,
      enqueuedCount: 2,
      failedEnqueueCount: 0,
      failedLeadIds: [],
    });
    expect(queue.add).toHaveBeenCalledTimes(2);
    expect(queue.add).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "alice@acme.io",
        campaignId: "cmp_1",
        leadId: "lead_1",
      }),
      expect.objectContaining({
        jobId: "cmp_1:alice@acme.io",
        attempts: 3,
      })
    );
  });

  it("prevents duplicate launches with ConflictError when already queued or processing", async () => {
    const repo = {
      findById: vi
        .fn()
        .mockResolvedValueOnce(makeCampaign({ status: "queued" }))
        .mockResolvedValueOnce(makeCampaign({ status: "processing" })),
    } as unknown as CampaignRepository;

    const service = new CampaignService(repo, { add: vi.fn() } as never);

    await expect(service.launchCampaign("cmp_1", "user_1")).rejects.toThrow(
      ConflictError
    );
    await expect(service.launchCampaign("cmp_1", "user_1")).rejects.toThrow(
      ConflictError
    );
  });

  it("handles partial enqueue failures and reports failedLeadIds", async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue(makeCampaign({ status: "draft" })),
      findEligibleRecipients: vi.fn().mockResolvedValue([
        { id: "lead_1", email: "a@test.com", name: "A", company: "Co" },
        { id: "lead_2", email: "b@test.com", name: "B", company: "Co" },
      ]),
      update: vi.fn().mockResolvedValue(makeCampaign({ status: "queued" })),
    } as unknown as CampaignRepository;

    const queue = {
      add: vi
        .fn()
        .mockResolvedValueOnce({ id: "job_1" })
        .mockRejectedValueOnce(new Error("Redis timeout")),
    };

    const service = new CampaignService(repo, queue as never);
    const result = await service.launchCampaign("cmp_1", "user_1");

    expect(result.enqueuedCount).toBe(1);
    expect(result.failedEnqueueCount).toBe(1);
    expect(result.failedLeadIds).toEqual(["lead_2"]);
  });

  it("marks campaign failed and throws 503 if all enqueue calls fail", async () => {
    const updateMock = vi.fn().mockResolvedValue(makeCampaign({ status: "failed" }));
    const repo = {
      findById: vi.fn().mockResolvedValue(makeCampaign({ status: "draft" })),
      findEligibleRecipients: vi.fn().mockResolvedValue([
        { id: "lead_1", email: "a@test.com", name: "A", company: "Co" },
      ]),
      update: updateMock,
    } as unknown as CampaignRepository;

    const queue = {
      add: vi.fn().mockRejectedValue(new Error("Redis down")),
    };

    const service = new CampaignService(repo, queue as never);
    await expect(service.launchCampaign("cmp_1", "user_1")).rejects.toThrow(
      AppError
    );
    expect(updateMock).toHaveBeenCalledWith("cmp_1", { status: "failed" });
  });
});
