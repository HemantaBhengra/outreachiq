import Queue from "bull";
import { workerEnv } from "../config/env";
import { ProviderThrottleError } from "../types/error";

const redisConfig = {
  host: workerEnv.REDIS_HOST,
  port: workerEnv.REDIS_PORT,
};

// Email job Queue with provider rate limiting and error-aware backoff
export const emailQueue = new Queue("emails", {
  redis: redisConfig,
  limiter: {
    max: workerEnv.EMAIL_RATE_LIMIT_MAX,
    duration: workerEnv.EMAIL_RATE_LIMIT_DURATION_MS,
  },
  settings: {
    backoffStrategies: {
      custom: (attemptsMade, err) => {
        if (err.name === "InvalidEmailDataError") {
          return -1;
        }
        if (err.name === "ProviderThrottleError") {
          const throttleErr = err as ProviderThrottleError;
          if (throttleErr.retryAfterMs && throttleErr.retryAfterMs > 0) {
            return throttleErr.retryAfterMs;
          }
          return Math.max(5000, 2000 * 2 ** (attemptsMade - 1));
        }
        return 1000 * 2 ** (attemptsMade - 1);
      },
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
