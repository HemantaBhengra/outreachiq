import { app } from "./app";
import { redis } from "./lib/redis";
import config from "./config/config";
import { log } from "./observability/logger";

const startServer = async () => {
  try {

    await redis.connect()
    log("info", "dependency_connected", { dependency: "redis" });

    app.listen(config.PORT, () => {
      log("info", "server_started", { port: config.PORT, environment: config.NODE_ENV });
    });
  } catch (error) {
    log("error", "server_start_failed", {
      errorType: error instanceof Error ? error.name : "UnknownError",
    });
    process.exit(1)
  }
};

startServer()
