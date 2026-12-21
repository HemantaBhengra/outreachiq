import { z } from "zod";
import { LeadRepository, leadRepository } from "../repositories/lead.repository";
import {
  CreateLeadInput,
  ImportLeadsResult,
  Lead,
  LeadQueryOptions,
  PaginatedLeadsResult,
  UpdateLeadInput,
} from "../types/lead.types";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors";

const csvRowEmailSchema = z.string().trim().email();

export function parseCsvLines(csv: string): string[][] {
  return csv
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, "")));
}

export class LeadService {
  constructor(private repository: LeadRepository) {}

  private async ensureCampaignOwnership(
    campaignId: string | null | undefined,
    userId: string
  ): Promise<void> {
    if (
      campaignId &&
      !(await this.repository.campaignBelongsToUser(campaignId, userId))
    ) {
      throw new NotFoundError("Campaign not found");
    }
  }

  async createLead(data: CreateLeadInput): Promise<Lead> {
    await this.ensureCampaignOwnership(data.campaignId, data.userId ?? "");
    const normalizedEmail = data.email.trim().toLowerCase();
    const existing = await this.repository.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError("A lead with this email already exists");
    }

    return await this.repository.create({
      ...data,
      email: normalizedEmail,
    });
  }

  async getAllLeads(
    userId: string,
    options: LeadQueryOptions = {}
  ): Promise<PaginatedLeadsResult> {
    return await this.repository.findAll(userId, options);
  }

  async getLeadById(id: string, userId: string): Promise<Lead> {
    const lead = await this.repository.findById(id);
    if (!lead) {
      throw new NotFoundError("Lead not found");
    }
    if (lead.userId !== userId) {
      throw new ForbiddenError("You do not have access to this lead");
    }
    return lead;
  }

  async updateLead(
    id: string,
    userId: string,
    data: UpdateLeadInput
  ): Promise<Lead> {
    await this.getLeadById(id, userId);
    await this.ensureCampaignOwnership(data.campaignId, userId);

    const payload: UpdateLeadInput = { ...data };
    if (payload.email) {
      payload.email = payload.email.trim().toLowerCase();
    }

    return await this.repository.update(id, payload);
  }

  async deleteLead(id: string, userId: string): Promise<Lead> {
    await this.getLeadById(id, userId);
    return await this.repository.delete(id);
  }

  async importLeadsFromCsv(
    userId: string,
    csv: string,
    campaignId?: string | null
  ): Promise<ImportLeadsResult> {
    await this.ensureCampaignOwnership(campaignId, userId);
    const rows = parseCsvLines(csv);
    const invalidRows: ImportLeadsResult["invalidRows"] = [];
    const validLeads: CreateLeadInput[] = [];
    const seenEmails = new Set<string>();
    let inPayloadDuplicates = 0;

    rows.forEach((cols, index) => {
      const rowNum = index + 1;
      // Skip header row if detected
      if (
        index === 0 &&
        cols[0]?.toLowerCase() === "email" &&
        cols[1]?.toLowerCase() === "name"
      ) {
        return;
      }

      const [rawEmail = "", rawName = "", rawCompany = ""] = cols;
      const emailCheck = csvRowEmailSchema.safeParse(rawEmail);

      if (!emailCheck.success) {
        invalidRows.push({
          row: rowNum,
          email: rawEmail,
          reason: "Invalid email address",
        });
        return;
      }

      if (!rawName || !rawCompany) {
        invalidRows.push({
          row: rowNum,
          email: emailCheck.data,
          reason: "Name and company are required",
        });
        return;
      }

      const normalizedEmail = emailCheck.data.toLowerCase();
      if (seenEmails.has(normalizedEmail)) {
        inPayloadDuplicates += 1;
        return;
      }

      seenEmails.add(normalizedEmail);
      validLeads.push({
        email: normalizedEmail,
        name: rawName,
        company: rawCompany,
        userId,
        campaignId: campaignId ?? null,
      });
    });

    const imported = await this.repository.createManyIgnoreDuplicates(
      validLeads,
      userId
    );
    const skippedDuplicates =
      inPayloadDuplicates + (validLeads.length - imported);

    return {
      imported,
      skippedDuplicates,
      invalidRows,
    };
  }
}

export const leadService = new LeadService(leadRepository);
