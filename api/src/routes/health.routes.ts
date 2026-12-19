import { Request, Response, Router } from "express";
import { prisma } from "../lib/prisma";
import { redis } from "../lib/redis";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

router.get("/ready", async (_req: Request, res: Response) => {
  const checks: { database: "ok" | "error"; redis: "ok" | "error" } = {
    database: "error",
    redis: "error",
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = "ok";
  } catch (error) {
    console.error("Readiness database check failed:", error);
  }

  try {
    if (redis.isOpen) {
      await redis.ping();
      checks.redis = "ok";
    }
  } catch (error) {
    console.error("Readiness Redis check failed:", error);
  }

  const isReady = checks.database === "ok" && checks.redis === "ok";
  res.status(isReady ? 200 : 503).json({
    status: isReady ? "ready" : "degraded",
    checks,
  });
});

export default router;
