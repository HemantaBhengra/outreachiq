import { describe, expect, it, vi } from "vitest";
import type { CampaignRepository } from "../repositories/campaign.repository";
import {
  assertValidStatusTransition,
  CampaignService,
} from "../services/campaign.service";
import type { Campaign } from "../types/campaign.types";
import {
  BadRequestError,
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
