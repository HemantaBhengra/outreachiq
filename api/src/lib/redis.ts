import { createClient } from "redis";
import { log } from "../observability/logger";

const host = process.env.REDIS_HOST || "localhost";
const port = Number.parseInt(process.env.REDIS_PORT || "6379", 10) || 6379;

const redis = createClient({
  socket: {
    host,
    port,
  },
});

redis.on("error", (error) => log("error", "redis_client_error", {
  errorType: error.name,
  errorCode: "code" in error && typeof error.code === "string" ? error.code : undefined,
}));

export { redis };
