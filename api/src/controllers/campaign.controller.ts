import { Request, Response } from "express";
import { campaignService } from "../services/campaign.service";
import { CampaignStatus } from "../types/campaign.types";
import { asyncHandler } from "../utils/asyncHandler";

class CampaignController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId as string;
    const { name, subject, body } = req.body;

    const campaign = await campaignService.createCampaign({
      name,
      subject,
      body,
      userId,
    });
    res.status(201).json(campaign);
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId as string;

    let page = parseInt(req.query.page as string) || 1;
    let limit = parseInt(req.query.limit as string) || 10;

    if (page < 1) page = 1;
    if (limit < 1 || limit > 100) limit = 10;

    const result = await campaignService.getAllCampaigns(userId, page, limit);
    res.status(200).json(result);
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const campaign = await campaignService.getCampaignById(id, userId);

    res.status(200).json(campaign);
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const campaign = await campaignService.updateCampaign(id, userId, req.body);

    res.status(200).json(campaign);
  });

  updateStatus = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const { status } = req.body as { status: CampaignStatus };
    const campaign = await campaignService.updateCampaignStatus(
      id,
      userId,
      status
    );

    res.status(200).json(campaign);
  });

  pause = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const campaign = await campaignService.pauseCampaign(id, userId);

    res.status(200).json(campaign);
  });

  resume = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const campaign = await campaignService.resumeCampaign(id, userId);

    res.status(200).json(campaign);
  });

  launch = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const result = await campaignService.launchCampaign(id, userId);

    res.status(202).json(result);
  });

  stats = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const stats = await campaignService.getCampaignStats(id, userId);

    res.status(200).json(stats);
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    await campaignService.deleteCampaign(id, userId);

    res.status(204).send();
  });
}

export const campaignController = new CampaignController();
