import { prisma } from "../lib/prisma";
import { redis } from "../lib/redis";
import { log } from "../observability/logger";
import {
  CreateLeadInput,
  Lead,
  LeadQueryOptions,
  PaginatedLeadsResult,
  UpdateLeadInput,
} from "../types/lead.types";

async function invalidateUserLeadCache(userId?: string | null): Promise<void> {
  if (!userId || !redis.isOpen) return;

  try {
    const keys: string[] = [];
    for await (const key of redis.scanIterator({
      MATCH: `leads:${userId}:*`,
      COUNT: 100,
    })) {
      keys.push(String(key));
    }
    if (keys.length > 0) {
      await redis.del(keys);
    }
  } catch (error) {
    log("warn", "cache_operation_failed", {
      operation: "invalidate_leads",
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
  }
}

export class LeadRepository {
  async campaignBelongsToUser(campaignId: string, userId: string): Promise<boolean> {
    const campaign = await prisma.campaign.findFirst({
      where: { id: campaignId, userId },
      select: { id: true },
    });
    return campaign !== null;
  }

  async create(data: CreateLeadInput): Promise<Lead> {
    const lead = await prisma.lead.create({
      data: {
        ...data,
        status: "pending",
      },
    });

    await invalidateUserLeadCache(lead.userId);
    return lead as Lead;
  }

  async createManyIgnoreDuplicates(
    rows: CreateLeadInput[],
    userId: string
  ): Promise<number> {
    if (rows.length === 0) return 0;

    const result = await prisma.lead.createMany({
      data: rows.map((row) => ({
        ...row,
        userId,
        status: "pending",
      })),
      skipDuplicates: true,
    });

    await invalidateUserLeadCache(userId);
    return result.count;
  }

  async findAll(
    userId: string,
    options: LeadQueryOptions = {}
  ): Promise<PaginatedLeadsResult> {
    const page = Math.max(1, options.page ?? 1);
    const limit = Math.min(100, Math.max(1, options.limit ?? 20));
    const search = options.search?.trim() || "";
    const status = options.status?.trim() || "";
    const campaignId = options.campaignId?.trim() || "";

    const cacheKey = `leads:${userId}:${page}:${limit}:${search}:${status}:${campaignId}`;

    if (redis.isOpen) {
      try {
        const cached = await redis.get(cacheKey);
        if (cached) {
          return JSON.parse(cached) as PaginatedLeadsResult;
        }
      } catch (error) {
        log("warn", "cache_operation_failed", {
          operation: "read_leads",
          errorType: error instanceof Error ? error.name : "UnknownError",
        });
      }
    }

    const where = {
      userId,
      ...(status ? { status } : {}),
      ...(campaignId ? { campaignId } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: "insensitive" as const } },
              { name: { contains: search, mode: "insensitive" as const } },
              { company: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const skip = (page - 1) * limit;
    const [total, leads] = await Promise.all([
      prisma.lead.count({ where }),
      prisma.lead.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const result: PaginatedLeadsResult = {
      leads: leads as Lead[],
      total,
      page,
      limit,
    };

    if (redis.isOpen) {
      try {
        await redis.setEx(cacheKey, 300, JSON.stringify(result));
      } catch (error) {
        log("warn", "cache_operation_failed", {
          operation: "write_leads",
          errorType: error instanceof Error ? error.name : "UnknownError",
        });
      }
    }

    return result;
  }

  async findById(id: string): Promise<Lead | null> {
    return (await prisma.lead.findUnique({
      where: { id },
    })) as Lead | null;
  }

  async findByEmail(email: string): Promise<Lead | null> {
    return (await prisma.lead.findUnique({
      where: { email: email.trim().toLowerCase() },
    })) as Lead | null;
  }

  async update(id: string, data: UpdateLeadInput): Promise<Lead> {
    const lead = (await prisma.lead.update({
      where: { id },
      data,
    })) as Lead;

    await invalidateUserLeadCache(lead.userId);
    return lead;
  }

  async delete(id: string): Promise<Lead> {
    const lead = (await prisma.lead.delete({
      where: { id },
    })) as Lead;

    await invalidateUserLeadCache(lead.userId);
    return lead;
  }
}

export const leadRepository = new LeadRepository();
