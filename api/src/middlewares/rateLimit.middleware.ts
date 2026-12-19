import { NextFunction, Request, Response } from "express";
import { redis } from "../lib/redis";

export const rateLimit = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!redis.isOpen) {
    return next();
  }

  try {
    const clientIp = req.ip || "unknown";
    const key = `rate-limit:${clientIp}`;

    const count = await redis.incr(key);
    if (count === 1) {
      await redis.expire(key, 60);
    }

    if (count > 100) {
      return res
        .status(429)
        .json({ message: "Too many requests. Try again later." });
    }
  } catch (error) {
    console.warn("Rate limiter Redis error (failing open):", error);
  }

  return next();
};
