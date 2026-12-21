import { afterAll, describe, expect, it } from "vitest";
import { createUnsubscribeToken, readUnsubscribeToken } from "../utils/unsubscribeToken";

const originalSecret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
process.env.EMAIL_UNSUBSCRIBE_SECRET = "unit-test-unsubscribe-secret-at-least-32-bytes";

afterAll(() => {
  if (originalSecret === undefined) delete process.env.EMAIL_UNSUBSCRIBE_SECRET;
  else process.env.EMAIL_UNSUBSCRIBE_SECRET = originalSecret;
});

describe("unsubscribe token integrity", () => {
  it("validates the signed lead id and permits idempotent reuse for that same lead", () => {
    const token = createUnsubscribeToken("lead-1");
    expect(readUnsubscribeToken(token)).toBe("lead-1");
    expect(readUnsubscribeToken(token)).toBe("lead-1");
  });

  it("rejects a modified recipient id, signature, or token structure", () => {
    const token = createUnsubscribeToken("lead-1");
    const [encodedId, signature] = token.split(".");
    const otherLeadId = Buffer.from("lead-2", "utf8").toString("base64url");
    const tamperedSignature = `${encodedId}.${Buffer.from("invalid").toString("base64url")}`;

    expect(readUnsubscribeToken(`${otherLeadId}.${signature}`)).toBeNull();
    expect(readUnsubscribeToken(tamperedSignature)).toBeNull();
    expect(readUnsubscribeToken(`${token}.extra`)).toBeNull();
  });
});
