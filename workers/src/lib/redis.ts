import { createClient } from "redis";
import { workerEnv } from "../config/env";

const redis = createClient({
  socket: {
    host: workerEnv.REDIS_HOST,
    port: workerEnv.REDIS_PORT,
  },
});

redis.on("error", (err) => console.log("Redis Client Error", err));

export { redis };
