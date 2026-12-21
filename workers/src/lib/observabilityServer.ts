import { createServer, Server } from "node:http";
import { campaignQueue, emailQueue, failedEmailsQueue } from "./queue";
import { prisma } from "./prisma";
import { redis } from "./redis";
import { log } from "./logger";
import { renderWorkerMetrics } from "./metrics";
import { workerEnv } from "../config/env";

let server: Server | undefined;

export function startObservabilityServer(): void {
  server = createServer(async (req, res) => {
    if (req.method !== "GET") {
      res.writeHead(405, { Allow: "GET" }).end();
      return;
    }

    if (req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ status: "ok" }));
      return;
    }

    if (req.url === "/ready") {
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
        await redis.ping();
        checks.redis = "ok";
      } catch (error) {
        log("error", "readiness_check_failed", {
          dependency: "redis",
          errorType: error instanceof Error ? error.name : "UnknownError",
        });
      }

      const ready = checks.database === "ok" && checks.redis === "ok";
      res.writeHead(ready ? 200 : 503, { "content-type": "application/json" });
      res.end(JSON.stringify({ status: ready ? "ready" : "degraded", checks }));
      return;
    }

    if (req.url === "/metrics") {
      try {
        const [emails, campaigns, failedEmails] = await Promise.all([
          emailQueue.getJobCounts(),
          campaignQueue.getJobCounts(),
          failedEmailsQueue.getJobCounts(),
        ]);
        res.writeHead(200, { "content-type": "text/plain; version=0.0.4; charset=utf-8" });
        res.end(renderWorkerMetrics({
          emails,
          campaigns,
          "failed-emails": failedEmails,
        }));
      } catch (error) {
        log("error", "queue_metrics_unavailable", {
          errorType: error instanceof Error ? error.name : "UnknownError",
        });
        res.writeHead(503, { "content-type": "text/plain; charset=utf-8" });
        res.end("queue metrics unavailable\n");
      }
      return;
    }

    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("not found\n");
  });

  server.on("error", (error) => log("error", "observability_server_error", {
    errorType: error.name,
    errorCode: "code" in error && typeof error.code === "string" ? error.code : undefined,
  }));
  server.listen(workerEnv.METRICS_PORT, "0.0.0.0", () => {
    log("info", "observability_server_started", { port: workerEnv.METRICS_PORT });
  });
}

export async function closeObservabilityServer(): Promise<void> {
  const activeServer = server;
  server = undefined;
  if (!activeServer?.listening) return;
  await new Promise<void>((resolve, reject) => {
    activeServer.close((error) => (error ? reject(error) : resolve()));
  });
}
