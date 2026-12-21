import "dotenv/config";

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const workerEnv = {
  REDIS_HOST: process.env.REDIS_HOST || "127.0.0.1",
  REDIS_PORT: parsePositiveInt(process.env.REDIS_PORT, 6379),
  METRICS_PORT: parsePositiveInt(process.env.METRICS_PORT, 9100),
  EMAIL_WORKER_CONCURRENCY: parsePositiveInt(
    process.env.EMAIL_WORKER_CONCURRENCY,
    5
  ),
  EMAIL_RATE_LIMIT_MAX: parsePositiveInt(process.env.EMAIL_RATE_LIMIT_MAX, 10),
  EMAIL_RATE_LIMIT_DURATION_MS: parsePositiveInt(
    process.env.EMAIL_RATE_LIMIT_DURATION_MS,
    1000
  ),
  EMAIL_PROVIDER: process.env.EMAIL_PROVIDER ?? "simulated",
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM,
  EMAIL_UNSUBSCRIBE_BASE_URL: process.env.EMAIL_UNSUBSCRIBE_BASE_URL,
  EMAIL_UNSUBSCRIBE_SECRET: process.env.EMAIL_UNSUBSCRIBE_SECRET,
};

if (!["simulated", "resend"].includes(workerEnv.EMAIL_PROVIDER)) {
  throw new Error("EMAIL_PROVIDER must be 'simulated' or 'resend'");
}

if (workerEnv.EMAIL_PROVIDER === "resend") {
  if (!workerEnv.RESEND_API_KEY) throw new Error("RESEND_API_KEY is required for Resend");
  if (!workerEnv.EMAIL_FROM) throw new Error("EMAIL_FROM is required for Resend");
  if (!workerEnv.EMAIL_UNSUBSCRIBE_BASE_URL) {
    throw new Error("EMAIL_UNSUBSCRIBE_BASE_URL is required for Resend");
  }
  if (
    !workerEnv.EMAIL_UNSUBSCRIBE_SECRET ||
    Buffer.byteLength(workerEnv.EMAIL_UNSUBSCRIBE_SECRET, "utf8") < 32
  ) {
    throw new Error("EMAIL_UNSUBSCRIBE_SECRET must contain at least 32 bytes");
  }
  let unsubscribeUrl: URL;
  try {
    unsubscribeUrl = new URL(workerEnv.EMAIL_UNSUBSCRIBE_BASE_URL);
  } catch {
    throw new Error("EMAIL_UNSUBSCRIBE_BASE_URL must be a valid absolute URL");
  }
  if (unsubscribeUrl.protocol !== "https:" && unsubscribeUrl.hostname !== "localhost") {
    throw new Error("EMAIL_UNSUBSCRIBE_BASE_URL must use HTTPS");
  }
}
