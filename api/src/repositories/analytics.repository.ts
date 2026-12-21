import { prisma } from "../lib/prisma";

function countsByStatus(groups: Array<{ status: string; _count: { _all: number } }>) {
  return Object.fromEntries(groups.map(({ status, _count }) => [status, _count._all]));
}

function sum(counts: Record<string, number>, statuses: string[]) {
  return statuses.reduce((total, status) => total + (counts[status] ?? 0), 0);
}

export class AnalyticsRepository {
  async getSummary(userId: string) {
    const [campaignGroups, totalLeads, deliveryGroups] = await Promise.all([
      prisma.campaign.groupBy({
        by: ["status"],
        where: { userId },
        _count: { _all: true },
      }),
      prisma.lead.count({ where: { userId } }),
      prisma.emailDelivery.groupBy({
        by: ["status"],
        where: { campaign: { is: { userId } } },
        _count: { _all: true },
      }),
    ]);

    const campaigns = countsByStatus(campaignGroups);
    const deliveries = countsByStatus(deliveryGroups);
    const totalCampaigns = sum(campaigns, Object.keys(campaigns));
    const totalDeliveries = sum(deliveries, Object.keys(deliveries));
    const deliveredEmails = deliveries.delivered ?? 0;
    const failedEmails = sum(deliveries, ["failed", "bounced"]);
    const pendingEmails = sum(deliveries, ["pending", "processing", "delayed"]);
    const resolvedDeliveries = sum(deliveries, [
      "delivered",
      "bounced",
      "complained",
      "failed",
      "suppressed",
    ]);
    const emailsSent = sum(deliveries, [
      "sent",
      "accepted",
      "delivered",
      "delayed",
      "bounced",
      "complained",
    ]);
    const completedCampaigns = campaigns.completed ?? 0;

    return {
      totalCampaigns,
      activeCampaigns: sum(campaigns, ["queued", "processing"]),
      completedCampaigns,
      totalLeads,
      totalDeliveries,
      emailsSent,
      deliveredEmails,
      failedEmails,
      pendingEmails,
      bouncedEmails: deliveries.bounced ?? 0,
      deliverySuccessRate: resolvedDeliveries === 0
        ? 0
        : Number(((deliveredEmails / resolvedDeliveries) * 100).toFixed(2)),
      campaignCompletionRate: totalCampaigns === 0
        ? 0
        : Number(((completedCampaigns / totalCampaigns) * 100).toFixed(2)),
    };
  }
}

export const analyticsRepository = new AnalyticsRepository();
