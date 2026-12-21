import { describe, expect, it, vi } from "vitest";
import type { LeadRepository } from "../repositories/lead.repository";
import { LeadService } from "../services/lead.service";
import type { Lead } from "../types/lead.types";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../utils/errors";

function makeLead(overrides: Partial<Lead> = {}): Lead {
  return {
    id: "lead_1",
    email: "alice@acme.io",
    name: "Alice",
    company: "Acme",
    userId: "user_1",
    campaignId: null,
    status: "pending",
    createdAt: new Date(),
    ...overrides,
  };
}

describe("LeadService — Ownership, Duplicates & CSV Import (Day 8)", () => {
  it("rejects assigning or importing a lead into another user's campaign", async () => {
    const repo = {
      campaignBelongsToUser: vi.fn().mockResolvedValue(false),
      findById: vi.fn().mockResolvedValue(makeLead()),
    } as unknown as LeadRepository;
    const service = new LeadService(repo);

    await expect(
      service.createLead({
        email: "new@example.com",
        name: "New Lead",
        company: "Example",
        userId: "user_1",
        campaignId: "foreign_campaign",
      })
    ).rejects.toThrow(NotFoundError);
    await expect(
      service.updateLead("lead_1", "user_1", { campaignId: "foreign_campaign" })
    ).rejects.toThrow(NotFoundError);
    await expect(
      service.importLeadsFromCsv(
        "user_1",
        "email,name,company\na@example.com,A,Example",
        "foreign_campaign"
      )
    ).rejects.toThrow(NotFoundError);
  });

  it("throws ConflictError when creating a lead with a duplicate email", async () => {
    const repo = {
      findByEmail: vi.fn().mockResolvedValue(makeLead()),
    } as unknown as LeadRepository;
    const service = new LeadService(repo);

    await expect(
      service.createLead({
        email: "ALICE@acme.io",
        name: "Alice",
        company: "Acme",
        userId: "user_1",
      })
    ).rejects.toThrow(ConflictError);
  });

  it("throws NotFoundError and ForbiddenError on unauthorized lead access", async () => {
    const repo = {
      findById: vi
        .fn()
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(makeLead({ userId: "user_1" })),
    } as unknown as LeadRepository;
    const service = new LeadService(repo);

    await expect(service.getLeadById("missing", "user_1")).rejects.toThrow(
      NotFoundError
    );
    await expect(service.getLeadById("lead_1", "user_2")).rejects.toThrow(
      ForbiddenError
    );
  });

  it("imports valid CSV rows, skips duplicates, and reports invalid rows", async () => {
    const repo = {
      createManyIgnoreDuplicates: vi.fn().mockResolvedValue(2),
      campaignBelongsToUser: vi.fn().mockResolvedValue(true),
    } as unknown as LeadRepository;
    const service = new LeadService(repo);

    const csv = [
      "email,name,company",
      "bob@northstar.dev,Bob,Northstar",
      "bad-email,Bad,BrokenCo",
      "carol@finscale.com,Carol,FinScale",
      "BOB@northstar.dev,Bob Dup,Northstar",
      "missing-company@test.com,NoCo,",
    ].join("\n");

    const result = await service.importLeadsFromCsv("user_1", csv, "cmp_1");

    expect(result.imported).toBe(2);
    expect(result.skippedDuplicates).toBe(1);
    expect(result.invalidRows).toHaveLength(2);
    expect(result.invalidRows[0]).toMatchObject({
      row: 3,
      reason: "Invalid email address",
    });
    expect(result.invalidRows[1]).toMatchObject({
      row: 6,
      reason: "Name and company are required",
    });
  });
});
