import { Request, Response, NextFunction } from "express";
import { redis } from "../lib/redis";
import { ServiceUnavailableError } from "../utils/errors";
import { verifyToken } from "../utils/jwt";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      authTokenId?: string;
      authTokenExpiresAt?: number;
    }
  }
}

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(401).json({ message: "No token provided" });
  }

  const match = /^Bearer\s+([^\s]+)$/i.exec(authHeader.trim());
  if (!match) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  const token = match[1];
  const decoder = verifyToken(token);

  if (!decoder) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  if (!redis.isOpen) {
    throw new ServiceUnavailableError("Session validation is unavailable");
  }

  if (await redis.get(`auth:revoked:${decoder.tokenId}`)) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }

  req.userId = decoder.userId;
  req.authTokenId = decoder.tokenId;
  req.authTokenExpiresAt = decoder.expiresAt;
  next();
};
