import { registerGracefulShutdown } from "./lib/shutdown";
import { log } from "./lib/logger";
import { redis } from "./lib/redis";
import { startObservabilityServer } from "./lib/observabilityServer";
import "./workers/emailWorker";

async function startWorker(): Promise<void> {
  try {
    await redis.connect();
    log("info", "dependency_connected", { dependency: "redis" });
    startObservabilityServer();
    registerGracefulShutdown();
    log("info", "worker_started");
  } catch (error) {
    log("error", "worker_start_failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
    process.exit(1);
  }
}

void startWorker();
