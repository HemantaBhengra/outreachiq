import { Request, Response, Router } from "express";
import { prisma } from "../lib/prisma";
import { redis } from "../lib/redis";
import { emailQueue } from "../lib/queue";
import { log } from "../observability/logger";
import { renderHttpMetrics } from "../observability/metrics";

const router = Router();

router.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

router.get("/metrics", async (_req: Request, res: Response) => {
  let output = renderHttpMetrics();
  try {
    const counts = await emailQueue.getJobCounts();
    for (const [state, count] of Object.entries(counts)) {
      output += `outreachiq_bull_jobs{queue="emails",state="${state}"} ${count}\n`;
    }
  } catch (error) {
    log("warn", "queue_metrics_unavailable", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
  }

  res.type("text/plain; version=0.0.4; charset=utf-8").status(200).send(output);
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
    log("error", "readiness_check_failed", {
      dependency: "postgres",
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
  }

  try {
    if (redis.isOpen) {
      await redis.ping();
      checks.redis = "ok";
    }
  } catch (error) {
    log("error", "readiness_check_failed", {
      dependency: "redis",
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
  }

  const isReady = checks.database === "ok" && checks.redis === "ok";
  res.status(isReady ? 200 : 503).json({
    status: isReady ? "ready" : "degraded",
    checks,
  });
});

export default router;
