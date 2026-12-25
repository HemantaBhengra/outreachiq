import Queue from "bull";
import { workerEnv } from "../config/env";
import { emailBackoffDelay } from "../services/retryPolicy";
import { getBullRedisOptions } from "./redisConfig";

const redisConfig = getBullRedisOptions();

// Email job Queue with provider rate limiting and error-aware backoff
export const emailQueue = new Queue("emails", {
  redis: redisConfig,
  limiter: {
    max: workerEnv.EMAIL_RATE_LIMIT_MAX,
    duration: workerEnv.EMAIL_RATE_LIMIT_DURATION_MS,
  },
  settings: {
    backoffStrategies: {
      custom: (attemptsMade, err) => emailBackoffDelay(attemptsMade, err),
    },
  },
});

// Campaign job queue
export const campaignQueue = new Queue("campaigns", {
  redis: redisConfig,
});

// Dead Letter Queue for permanently failed email jobs
export const failedEmailsQueue = new Queue("failed-emails", {
  redis: redisConfig,
});

export default { emailQueue, campaignQueue, failedEmailsQueue };
