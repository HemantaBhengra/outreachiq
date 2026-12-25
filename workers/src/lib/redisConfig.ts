import type { RedisClientOptions } from "redis";
import { workerEnv } from "../config/env";

export interface BullRedisConfig {
  host: string;
  port: number;
  username?: string;
  password?: string;
  tls?: { rejectUnauthorized: boolean };
}

export function getNodeRedisOptions(): RedisClientOptions {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (redisUrl) {
    const isTls = redisUrl.startsWith("rediss://");
    return {
      url: redisUrl,
      ...(isTls
        ? {
            socket: {
              tls: true,
              rejectUnauthorized: false,
            },
          }
        : {}),
    };
  }

  const password = process.env.REDIS_PASSWORD || undefined;
  return {
    ...(password ? { password } : {}),
    socket: {
      host: workerEnv.REDIS_HOST,
      port: workerEnv.REDIS_PORT,
    },
  };
}

export function getBullRedisOptions(): BullRedisConfig {
  const redisUrl = process.env.REDIS_URL?.trim();
  if (redisUrl) {
    const parsed = new URL(redisUrl);
    const isTls = parsed.protocol === "rediss:";
    return {
      host: parsed.hostname,
      port: parsed.port ? Number.parseInt(parsed.port, 10) : 6379,
      ...(parsed.username ? { username: decodeURIComponent(parsed.username) } : {}),
      ...(parsed.password ? { password: decodeURIComponent(parsed.password) } : {}),
      ...(isTls ? { tls: { rejectUnauthorized: false } } : {}),
    };
  }

  const password = process.env.REDIS_PASSWORD || undefined;
  return {
    host: workerEnv.REDIS_HOST,
    port: workerEnv.REDIS_PORT,
    ...(password ? { password } : {}),
  };
}
