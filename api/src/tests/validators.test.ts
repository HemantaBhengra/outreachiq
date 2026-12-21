import { describe, expect, it } from "vitest";
import { signupSchema } from "../validators/auth.validator";
import { createCampaignSchema } from "../validators/campaign.validator";
import { createLeadSchema } from "../validators/lead.validator";
import { unsubscribeSchema } from "../validators/unsubscribe.validator";

describe("request schemas", () => {
  it("normalizes signup email and rejects passwords beyond bcrypt's byte limit", () => {
    expect(signupSchema.parse({ email: "  PERSON@Example.com ", password: "Strong-password-123" }))
      .toMatchObject({ email: "person@example.com" });

    // Multi-byte input can be below the character limit while exceeding 72 bytes.
    const overByteLimit = "é".repeat(37);
    expect(signupSchema.safeParse({ email: "person@example.com", password: overByteLimit }).success)
      .toBe(false);
  });

  it("rejects incomplete campaigns and trims required lead fields", () => {
    expect(createCampaignSchema.safeParse({ name: "Campaign", subject: "", body: "Body" }).success)
      .toBe(false);
    expect(createLeadSchema.parse({
      email: " person@example.com ",
      name: " Person ",
      company: " Example ",
      consentAt: "2026-12-20T00:00:00.000Z",
      consentSource: "signup form",
    })).toMatchObject({ email: "person@example.com", name: "Person", company: "Example" });
  });

  it("requires consent time and source together and validates unsubscribe token shape", () => {
    expect(createLeadSchema.safeParse({
      email: "person@example.com",
      name: "Person",
      company: "Example",
      consentAt: "2026-12-20T00:00:00.000Z",
    }).success).toBe(false);
    expect(unsubscribeSchema.safeParse({ token: "bad token" }).success).toBe(false);
    expect(unsubscribeSchema.safeParse({ token: "header.payload" }).success).toBe(true);
  });
});
