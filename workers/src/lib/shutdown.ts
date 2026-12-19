import { prisma } from "./prisma";
import { campaignQueue, emailQueue, failedEmailsQueue } from "./queue";
import { redis } from "./redis";

let isShuttingDown = false;

export async function shutdown(
  signal: string,
  { exitProcess = true, timeoutMs = 15_000 } = {}
): Promise<void> {
  if (isShuttingDown) {
    console.log(`Shutdown already in progress (received ${signal})`);
    return;
  }
  isShuttingDown = true;
  console.log(`\nReceived ${signal}. Starting graceful shutdown...`);

  const forceTimer = setTimeout(() => {
    console.error("Graceful shutdown timed out; forcing exit.");
    if (exitProcess) process.exit(1);
  }, timeoutMs);
  forceTimer.unref();

  let hadError = false;

  // 1. Close Bull queues (waits for active jobs in this worker to finish)
  const queueResults = await Promise.allSettled([
    emailQueue.close(),
    campaignQueue.close(),
    failedEmailsQueue.close(),
  ]);

  for (const result of queueResults) {
    if (result.status === "rejected") {
      hadError = true;
      console.error("Error closing Bull queue:", result.reason);
    }
  }

  // 2. Close standalone Redis client if open
  try {
    if (redis.isOpen) {
      await redis.quit();
    }
  } catch (error) {
    hadError = true;
    console.error("Error closing Redis client:", error);
  }

  // 3. Disconnect Prisma
  try {
    await prisma.$disconnect();
  } catch (error) {
    hadError = true;
    console.error("Error disconnecting Prisma:", error);
  }

  clearTimeout(forceTimer);
  console.log("Graceful shutdown complete.");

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
