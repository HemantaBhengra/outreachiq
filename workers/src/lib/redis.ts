import { createClient } from "redis";

const redis = createClient({
  socket: {
    host: "172.23.32.1",
    port: 6379,
  },
});

redis.on("error", (err) => console.log("Redis Client Error", err));

export { redis }