import { Request, Response } from "express";
import { leadService } from "../services/lead.service";
import { asyncHandler } from "../utils/asyncHandler";

class LeadController {
  create = asyncHandler(async (req: Request, res: Response) => {
    const { email, name, company, campaignId, consentAt, consentSource } = req.body;
    const userId = req.userId as string;

    const lead = await leadService.createLead({
      email,
      name,
      company,
      campaignId: campaignId ?? null,
      consentAt: consentAt ? new Date(consentAt) : null,
      consentSource: consentSource ?? null,
      userId,
    });

    res.status(201).json(lead);
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId as string;
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const search = (req.query.search as string) || undefined;
    const status = (req.query.status as string) || undefined;
    const campaignId = (req.query.campaignId as string) || undefined;

    const result = await leadService.getAllLeads(userId, {
      page,
      limit,
      search,
      status,
      campaignId,
    });

    res.status(200).json(result);
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const lead = await leadService.getLeadById(id, userId);

    res.status(200).json(lead);
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    const payload = { ...req.body };
    if (typeof payload.consentAt === "string") {
      payload.consentAt = new Date(payload.consentAt);
    }
    const lead = await leadService.updateLead(id, userId, payload);

    res.status(200).json(lead);
  });

  delete = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params as { id: string };
    const userId = req.userId as string;
    await leadService.deleteLead(id, userId);

    res.status(204).send();
  });

  importCsv = asyncHandler(async (req: Request, res: Response) => {
    const userId = req.userId as string;
    const { csv, campaignId } = req.body as {
      csv: string;
      campaignId?: string | null;
    };

    const result = await leadService.importLeadsFromCsv(
      userId,
      csv,
      campaignId
    );

    res.status(201).json(result);
  });
}

export const leadController = new LeadController();
