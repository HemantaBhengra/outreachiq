import { createClient } from "redis";
import { workerEnv } from "../config/env";
import { log } from "./logger";

const redis = createClient({
  socket: {
    host: workerEnv.REDIS_HOST,
    port: workerEnv.REDIS_PORT,
  },
});

redis.on("error", (error) => log("error", "redis_client_error", {
  errorType: error.name,
  errorCode: "code" in error && typeof error.code === "string" ? error.code : undefined,
}));

export { redis };
