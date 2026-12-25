import { Server } from "node:http";
import { app } from "./app";
import config from "./config/config";
import { prisma } from "./lib/prisma";
import { emailQueue, failedEmailsQueue } from "./lib/queue";
import { redis } from "./lib/redis";
import { log } from "./observability/logger";

let server: Server | undefined;
let isShuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;
  log("info", "api_shutdown_started", { signal });

  const forceTimer = setTimeout(() => {
    log("error", "api_shutdown_timed_out");
    process.exit(1);
  }, 15_000);
  forceTimer.unref();

  if (server?.listening) {
    await new Promise<void>((resolve) => {
      server?.close(() => resolve());
    });
  }

  await Promise.allSettled([emailQueue.close(), failedEmailsQueue.close()]);

  try {
    if (redis.isOpen) {
      await redis.quit();
    }
  } catch (error) {
    log("error", "redis_close_failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
  }

  try {
    await prisma.$disconnect();
  } catch (error) {
    log("error", "database_disconnect_failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
  }

  clearTimeout(forceTimer);
  log("info", "api_shutdown_complete");
  process.exit(0);
}

const startServer = async () => {
  try {
    await redis.connect();
    log("info", "dependency_connected", { dependency: "redis" });

    server = app.listen(config.PORT, "0.0.0.0", () => {
      log("info", "server_started", {
        port: config.PORT,
        environment: config.NODE_ENV,
      });
    });

    process.on("SIGINT", () => void shutdown("SIGINT"));
    process.on("SIGTERM", () => void shutdown("SIGTERM"));
  } catch (error) {
    log("error", "server_start_failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
    process.exit(1);
  }
};

void startServer();
