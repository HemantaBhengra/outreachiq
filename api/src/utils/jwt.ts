import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";

const JWT_ISSUER = "outreachiq-api";
const JWT_AUDIENCE = "outreachiq-api";

function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("JWT_SECRET must contain at least 32 bytes");
  }
  return secret;
}

export interface AuthTokenClaims {
  userId: string;
  tokenId: string;
  expiresAt: number;
}

export const generateToken = (userId: string): string => {
  return jwt.sign({ userId }, getSecret(), {
    algorithm: "HS256",
    expiresIn: "15m",
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    jwtid: randomUUID(),
  });
};

export const verifyToken = (token: string): AuthTokenClaims | null => {
  try {
    const payload = jwt.verify(token, getSecret(), {
      algorithms: ["HS256"],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    if (
      typeof payload === "string" ||
      typeof payload.userId !== "string" ||
      typeof payload.jti !== "string" ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      tokenId: payload.jti,
      expiresAt: payload.exp,
    };
  } catch {
    return null;
  }
};
