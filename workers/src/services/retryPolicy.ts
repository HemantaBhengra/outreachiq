import { ProviderThrottleError } from "../types/error.ts";

export function emailBackoffDelay(attemptsMade: number, error: Error): number {
  if (error.name === "InvalidEmailDataError" || error.name === "PermanentProviderError") {
    return -1;
  }
  if (error.name === "ProviderThrottleError") {
    const throttleError = error as ProviderThrottleError;
    if (throttleError.retryAfterMs && throttleError.retryAfterMs > 0) {
      return throttleError.retryAfterMs;
    }
    return Math.max(5000, 2000 * 2 ** (attemptsMade - 1));
  }
  return 1000 * 2 ** (attemptsMade - 1);
}
