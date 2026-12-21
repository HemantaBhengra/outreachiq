import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/prisma", () => ({
  prisma: {
    campaign: { groupBy: vi.fn() },
    lead: { count: vi.fn() },
    emailDelivery: { groupBy: vi.fn() },
  },
}));

import { app } from "../app";
import { prisma } from "../lib/prisma";
import { generateToken } from "../utils/jwt";

describe("Account analytics", () => {
  const userId = "analytics-user";
  const authorization = `Bearer ${generateToken(userId)}`;

  beforeEach(() => {
    vi.mocked(prisma.campaign.groupBy).mockResolvedValue([
      { status: "queued", _count: { _all: 1 } },
      { status: "completed", _count: { _all: 1 } },
      { status: "draft", _count: { _all: 1 } },
    ] as never);
    vi.mocked(prisma.lead.count).mockResolvedValue(2);
    vi.mocked(prisma.emailDelivery.groupBy).mockResolvedValue([
      { status: "delivered", _count: { _all: 1 } },
      { status: "bounced", _count: { _all: 1 } },
      { status: "processing", _count: { _all: 1 } },
      { status: "failed", _count: { _all: 1 } },
      { status: "accepted", _count: { _all: 1 } },
    ] as never);
  });

  it("returns database aggregate metrics scoped to the authenticated account", async () => {
    const response = await request(app)
      .get("/analytics")
      .set("Authorization", authorization);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      totalCampaigns: 3,
      activeCampaigns: 1,
      completedCampaigns: 1,
      totalLeads: 2,
      totalDeliveries: 5,
      emailsSent: 3,
      deliveredEmails: 1,
      failedEmails: 2,
      pendingEmails: 1,
      bouncedEmails: 1,
      deliverySuccessRate: 33.33,
      campaignCompletionRate: 33.33,
    });
    expect(prisma.campaign.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId },
    }));
    expect(prisma.lead.count).toHaveBeenCalledWith({ where: { userId } });
    expect(prisma.emailDelivery.groupBy).toHaveBeenCalledWith(expect.objectContaining({
      where: { campaign: { is: { userId } } },
    }));
  });

  it("returns zero rates when there are no campaigns or resolved deliveries", async () => {
    vi.mocked(prisma.campaign.groupBy).mockResolvedValue([]);
    vi.mocked(prisma.lead.count).mockResolvedValue(0);
    vi.mocked(prisma.emailDelivery.groupBy).mockResolvedValue([]);

    const response = await request(app)
      .get("/analytics")
      .set("Authorization", authorization);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      totalCampaigns: 0,
      totalLeads: 0,
      totalDeliveries: 0,
      deliverySuccessRate: 0,
      campaignCompletionRate: 0,
    });
  });

  it("requires authentication", async () => {
    const response = await request(app).get("/analytics");
    expect(response.status).toBe(401);
  });
});
