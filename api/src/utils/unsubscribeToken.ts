import { createHmac, timingSafeEqual } from "node:crypto";
import { ServiceUnavailableError } from "./errors";

function getSecret(): string {
  const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new ServiceUnavailableError("Unsubscribe service is not configured");
  }
  return secret;
}

function signature(leadId: string): Buffer {
  return createHmac("sha256", getSecret()).update(leadId).digest();
}

export function createUnsubscribeToken(leadId: string): string {
  const encodedId = Buffer.from(leadId, "utf8").toString("base64url");
  const encodedSignature = signature(leadId).toString("base64url");
  return `${encodedId}.${encodedSignature}`;
}

export function readUnsubscribeToken(token: string): string | null {
  const [encodedId, encodedSignature, extra] = token.split(".");
  if (!encodedId || !encodedSignature || extra) return null;
  try {
    const leadId = Buffer.from(encodedId, "base64url").toString("utf8");
    const provided = Buffer.from(encodedSignature, "base64url");
    const expected = signature(leadId);
    if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return null;
    }
    return leadId;
  } catch {
    return null;
  }
}
