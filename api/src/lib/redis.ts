import { createClient } from "redis";

const host = process.env.REDIS_HOST || "localhost";
const port = Number.parseInt(process.env.REDIS_PORT || "6379", 10) || 6379;

const redis = createClient({
  socket: {
    host,
    port,
  },
});

redis.on("error", (err) => console.log("Redis Client Error", err));

export { redis };
