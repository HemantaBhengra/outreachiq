import { Request, Response } from "express";
import { analyticsService } from "../services/analytics.service";
import { asyncHandler } from "../utils/asyncHandler";

export const analyticsController = asyncHandler(async (req: Request, res: Response) => {
  const summary = await analyticsService.getSummary(req.userId as string);
  res.status(200).json(summary);
});
