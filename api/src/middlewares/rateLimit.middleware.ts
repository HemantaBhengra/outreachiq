import { NextFunction, Request, Response } from "express";
import { redis } from "../lib/redis";
import { log } from "../observability/logger";
import { ServiceUnavailableError } from "../utils/errors";

interface RateLimitOptions {
  max: number;
  windowSeconds: number;
  keyPrefix: string;
  failClosed?: boolean;
}

export function createRateLimit({
  max,
  windowSeconds,
  keyPrefix,
  failClosed = false,
}: RateLimitOptions) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (!redis.isOpen) {
      if (failClosed) throw new ServiceUnavailableError("Rate limiting is unavailable");
      return next();
    }

    try {
      const clientIp = req.ip || "unknown";
      const count = await redis.incr(`${keyPrefix}:${clientIp}`);
      if (count === 1) await redis.expire(`${keyPrefix}:${clientIp}`, windowSeconds);

      if (count > max) {
        return res.status(429).json({ message: "Too many requests. Try again later." });
      }
    } catch (error) {
      if (failClosed) throw new ServiceUnavailableError("Rate limiting is unavailable");
      log("warn", "rate_limit_redis_error", {
        policy: keyPrefix,
        errorType: error instanceof Error ? error.name : "UnknownError",
      });
    }

    return next();
  };
}

export const rateLimit = createRateLimit({
  max: 100,
  windowSeconds: 60,
  keyPrefix: "rate-limit:global",
  failClosed: true,
});

export const authRateLimit = createRateLimit({
  max: 10,
  windowSeconds: 15 * 60,
  keyPrefix: "rate-limit:auth",
  failClosed: true,
});
