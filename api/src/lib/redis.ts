import { createClient } from "redis";
import { log } from "../observability/logger";
import { getNodeRedisOptions } from "./redisConfig";

const redis = createClient(
  getNodeRedisOptions() as {
    url?: string;
    password?: string;
    socket?: { host?: string; port?: number };
  }
);

redis.on("error", (error) => log("error", "redis_client_error", {
  errorType: error.name,
  errorCode: "code" in error && typeof error.code === "string" ? error.code : undefined,
}));

export { redis };
