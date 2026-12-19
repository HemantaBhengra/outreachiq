import "dotenv/config";

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const workerEnv = {
  REDIS_HOST: process.env.REDIS_HOST || "127.0.0.1",
  REDIS_PORT: parsePositiveInt(process.env.REDIS_PORT, 6379),
  EMAIL_WORKER_CONCURRENCY: parsePositiveInt(
    process.env.EMAIL_WORKER_CONCURRENCY,
    5
  ),
  EMAIL_RATE_LIMIT_MAX: parsePositiveInt(process.env.EMAIL_RATE_LIMIT_MAX, 10),
  EMAIL_RATE_LIMIT_DURATION_MS: parsePositiveInt(
    process.env.EMAIL_RATE_LIMIT_DURATION_MS,
    1000
  ),
};
