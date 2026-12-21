import { prisma } from "./prisma";
import { campaignQueue, emailQueue, failedEmailsQueue } from "./queue";
import { redis } from "./redis";
import { closeObservabilityServer } from "./observabilityServer";
import { log } from "./logger";

let isShuttingDown = false;

export async function shutdown(
  signal: string,
  { exitProcess = true, timeoutMs = 15_000 } = {}
): Promise<void> {
  if (isShuttingDown) {
    log("warn", "shutdown_already_in_progress", { signal });
    return;
  }
  isShuttingDown = true;
  log("info", "shutdown_started", { signal });

  const forceTimer = setTimeout(() => {
    log("error", "shutdown_timed_out");
    if (exitProcess) process.exit(1);
  }, timeoutMs);
  forceTimer.unref();

  let hadError = false;

  try {
    await closeObservabilityServer();
  } catch (error) {
    hadError = true;
    log("error", "observability_server_close_failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
  }

  // 1. Close Bull queues (waits for active jobs in this worker to finish)
  const queueResults = await Promise.allSettled([
    emailQueue.close(),
    campaignQueue.close(),
    failedEmailsQueue.close(),
  ]);

  for (const result of queueResults) {
    if (result.status === "rejected") {
      hadError = true;
      log("error", "queue_close_failed", {
        errorType: result.reason instanceof Error ? result.reason.name : "UnknownError",
      });
    }
  }

  // 2. Close standalone Redis client if open
  try {
    if (redis.isOpen) {
      await redis.quit();
    }
  } catch (error) {
    hadError = true;
      log("error", "redis_close_failed", {
        errorType: error instanceof Error ? error.name : "UnknownError",
      });
  }

  // 3. Disconnect Prisma
  try {
    await prisma.$disconnect();
  } catch (error) {
    hadError = true;
      log("error", "database_disconnect_failed", {
        errorType: error instanceof Error ? error.name : "UnknownError",
      });
  }

  clearTimeout(forceTimer);
  log("info", "shutdown_complete", { hadError });

  if (exitProcess) {
    process.exit(hadError ? 1 : 0);
  }
}

export function registerGracefulShutdown(timeoutMs = 15_000): void {
  process.on("SIGINT", () => {
    void shutdown("SIGINT", { exitProcess: true, timeoutMs });
  });

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM", { exitProcess: true, timeoutMs });
  });
}
