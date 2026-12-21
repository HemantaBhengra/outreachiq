import { prisma } from "../lib/prisma";
import { redis } from "../lib/redis";
import { log } from "../observability/logger";
import {
  Campaign,
  CreateCampaignInput,
  UpdateCampaignInput,
} from "../types/campaign.types";

async function invalidateUserCampaignCache(userId: string): Promise<void> {
  if (!redis.isOpen) return;

  try {
    const keys: string[] = [];
    for await (const key of redis.scanIterator({
      MATCH: `campaigns:${userId}:*`,
      COUNT: 100,
    })) {
      keys.push(String(key));
    }
    if (keys.length > 0) {
      await redis.del(keys);
    }
  } catch (error) {
    log("warn", "cache_operation_failed", {
      operation: "invalidate_campaigns",
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
  }
}

export class CampaignRepository {
  async create(data: CreateCampaignInput): Promise<Campaign> {
    const campaign = await prisma.campaign.create({
      data: {
        ...data,
        status: "draft",
      },
      include: {
        leads: true,
      },
    });

    await invalidateUserCampaignCache(data.userId);
    return campaign;
  }

  async findAll(
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<{ campaigns: Campaign[]; total: number }> {
    const cacheKey = `campaigns:${userId}:${page}:${limit}`;

    if (redis.isOpen) {
      try {
        const cached = await redis.get(cacheKey);
        if (cached) {
          return JSON.parse(cached) as { campaigns: Campaign[]; total: number };
        }
      } catch (error) {
        log("warn", "cache_operation_failed", {
          operation: "read_campaigns",
          errorType: error instanceof Error ? error.name : "UnknownError",
        });
      }
    }

    const skip = (page - 1) * limit;
    const [total, campaigns] = await Promise.all([
      prisma.campaign.count({ where: { userId } }),
      prisma.campaign.findMany({
        where: { userId },
        include: { leads: true },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const result = { campaigns, total };

    if (redis.isOpen) {
      try {
        await redis.setEx(cacheKey, 300, JSON.stringify(result));
      } catch (error) {
        log("warn", "cache_operation_failed", {
          operation: "write_campaigns",
          errorType: error instanceof Error ? error.name : "UnknownError",
        });
      }
    }

    return result;
  }

  async findById(id: string): Promise<Campaign | null> {
    return await prisma.campaign.findUnique({
      where: { id },
      include: {
        leads: true,
      },
    });
  }

  async update(id: string, data: UpdateCampaignInput): Promise<Campaign> {
    const campaign = await prisma.campaign.update({
      where: { id },
      data,
      include: {
        leads: true,
      },
    });

    await invalidateUserCampaignCache(campaign.userId);
    return campaign;
  }

  async findEligibleRecipients(campaignId: string, userId: string) {
    const suppressions = await prisma.suppressionList.findMany({
      select: { email: true },
    });
    return await prisma.lead.findMany({
      where: {
        campaignId,
        userId,
        status: { in: ["pending", "failed"] },
        consentAt: { not: null },
        consentSource: { not: null },
        email: { notIn: suppressions.map((entry) => entry.email) },
      },
      select: {
        id: true,
        email: true,
        name: true,
        company: true,
      },
    });
  }

  async getStats(campaignId: string) {
    const [leadGroups, deliveryGroups] = await Promise.all([
      prisma.lead.groupBy({
        by: ["status"],
        where: { campaignId },
        _count: { _all: true },
      }),
      prisma.emailDelivery.groupBy({
        by: ["status"],
        where: { campaignId },
        _count: { _all: true },
      }),
    ]);

    const leadCounts: Record<string, number> = {};
    for (const g of leadGroups) {
      leadCounts[g.status] = g._count._all;
    }

    const deliveryCounts: Record<string, number> = {};
    for (const g of deliveryGroups) {
      deliveryCounts[g.status] = g._count._all;
    }

    return {
      totalLeads: Object.values(leadCounts).reduce((a, b) => a + b, 0),
      pendingLeads: leadCounts.pending ?? 0,
      sentDeliveries: deliveryCounts.sent ?? 0,
      acceptedDeliveries: deliveryCounts.accepted ?? 0,
      processingDeliveries: deliveryCounts.processing ?? 0,
      failedDeliveries: deliveryCounts.failed ?? 0,
    };
  }

  async delete(id: string): Promise<Campaign> {
    const campaign = await prisma.campaign.delete({
      where: { id },
      include: {
        leads: true,
      },
    });

    await invalidateUserCampaignCache(campaign.userId);
    return campaign;
  }
}

export const campaignRepository = new CampaignRepository();
