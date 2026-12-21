import { ProviderThrottleError } from "../types/error.ts";

export class PermanentProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PermanentProviderError";
  }
}

export class RetryableProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RetryableProviderError";
  }
}

export interface SendEmailInput {
  from: string;
  to: string;
  subject: string;
  html: string;
  idempotencyKey: string;
  unsubscribeUrl: string;
}

export interface EmailProvider {
  send(input: SendEmailInput): Promise<{ providerMessageId: string }>;
}

export class ResendEmailProvider implements EmailProvider {
  private readonly apiKey: string;
  private readonly timeoutMs: number;

  constructor(apiKey: string, timeoutMs = 10_000) {
    this.apiKey = apiKey;
    this.timeoutMs = timeoutMs;
  }

  async send(input: SendEmailInput): Promise<{ providerMessageId: string }> {
    let response: Response;
    try {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": input.idempotencyKey,
        },
        body: JSON.stringify({
          from: input.from,
          to: [input.to],
          subject: input.subject,
          html: input.html,
          headers: {
            "List-Unsubscribe": `<${input.unsubscribeUrl}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      throw new RetryableProviderError(
        error instanceof Error ? `Resend request failed: ${error.message}` : "Resend request failed"
      );
    }

    const responseBody = await response.json().catch(() => ({})) as {
      id?: unknown;
      message?: unknown;
      name?: unknown;
    };

    if (response.status === 429) {
      const retryAfter = response.headers.get("retry-after");
      const retryAfterMs = retryAfter ? Math.max(0, Number(retryAfter) * 1000) : undefined;
      throw new ProviderThrottleError("Resend rate limit exceeded", retryAfterMs);
    }

    if (response.status === 409 && responseBody.name === "concurrent_idempotent_requests") {
      throw new RetryableProviderError("Resend is processing this idempotent request");
    }

    if ([400, 401, 403, 404, 409, 422].includes(response.status)) {
      const detail = typeof responseBody.message === "string" ? responseBody.message : "Request rejected";
      throw new PermanentProviderError(`Resend rejected the email (${response.status}): ${detail}`);
    }

    if (response.status >= 500) {
      throw new RetryableProviderError(`Resend returned server error ${response.status}`);
    }

    if (!response.ok || typeof responseBody.id !== "string") {
      throw new RetryableProviderError(`Unexpected Resend response (${response.status})`);
    }

    return { providerMessageId: responseBody.id };
  }
}
