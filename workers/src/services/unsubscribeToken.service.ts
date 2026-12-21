import { createHmac, timingSafeEqual } from "node:crypto";

function signature(leadId: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(leadId).digest();
}

export function createUnsubscribeToken(leadId: string, secret: string): string {
  const encodedId = Buffer.from(leadId, "utf8").toString("base64url");
  const encodedSignature = signature(leadId, secret).toString("base64url");
  return `${encodedId}.${encodedSignature}`;
}

export function readUnsubscribeToken(token: string, secret: string): string | null {
  const [encodedId, encodedSignature, extra] = token.split(".");
  if (!encodedId || !encodedSignature || extra) return null;
  try {
    const leadId = Buffer.from(encodedId, "base64url").toString("utf8");
    const provided = Buffer.from(encodedSignature, "base64url");
    const expected = signature(leadId, secret);
    if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return null;
    }
    return leadId;
  } catch {
    return null;
  }
}
