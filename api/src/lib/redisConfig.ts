import type { RedisClientOptions } from "redis";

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

  const host = process.env.REDIS_HOST || "localhost";
  const port = Number.parseInt(process.env.REDIS_PORT || "6379", 10) || 6379;
  const password = process.env.REDIS_PASSWORD || undefined;

  return {
    ...(password ? { password } : {}),
    socket: {
      host,
      port,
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

  const host = process.env.REDIS_HOST || "localhost";
  const port = Number.parseInt(process.env.REDIS_PORT || "6379", 10) || 6379;
  const password = process.env.REDIS_PASSWORD || undefined;

  return {
    host,
    port,
    ...(password ? { password } : {}),
  };
}
