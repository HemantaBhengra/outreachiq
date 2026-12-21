import { analyticsRepository, AnalyticsRepository } from "../repositories/analytics.repository";

export class AnalyticsService {
  constructor(private repository: AnalyticsRepository = analyticsRepository) {}

  async getSummary(userId: string) {
    return this.repository.getSummary(userId);
  }
}

export const analyticsService = new AnalyticsService();
