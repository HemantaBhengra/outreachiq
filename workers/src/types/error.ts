export class InvalidEmailDataError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidEmailDataError";
  }
}

export class ProviderThrottleError extends Error {
  retryAfterMs?: number;

  constructor(message: string, retryAfterMs?: number) {
    super(message);
    this.name = "ProviderThrottleError";
    this.retryAfterMs = retryAfterMs;
  }
}

