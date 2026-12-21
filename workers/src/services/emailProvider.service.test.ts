import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import {
  PermanentProviderError,
  ResendEmailProvider,
  RetryableProviderError,
} from "./emailProvider.service.ts";
import { ProviderThrottleError } from "../types/error.ts";

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
});

const input = {
  from: "OutreachIQ <sender@example.com>",
  to: "recipient@example.com",
  subject: "Hello",
  html: "<p>Hello</p>",
  idempotencyKey: "campaign-1:recipient@example.com",
  unsubscribeUrl: "https://api.example.com/unsubscribe?token=abc",
};

test("Resend sends an idempotent request with unsubscribe headers", async () => {
  let captured: { headers?: Record<string, string>; body?: string } | undefined;
  globalThis.fetch = (async (_url, init) => {
    captured = {
      headers: init?.headers as Record<string, string> | undefined,
      body: typeof init?.body === "string" ? init.body : undefined,
    };
    return new Response(JSON.stringify({ id: "provider-message-1" }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;

  const result = await new ResendEmailProvider("test-key").send(input);
  assert.equal(result.providerMessageId, "provider-message-1");
  const headers = new Headers(captured?.headers);
  assert.equal(headers.get("Authorization"), "Bearer test-key");
  assert.equal(headers.get("Idempotency-Key"), input.idempotencyKey);
  const body = JSON.parse(String(captured?.body));
  assert.equal(body.headers["List-Unsubscribe"], `<${input.unsubscribeUrl}>`);
  assert.equal(body.headers["List-Unsubscribe-Post"], "List-Unsubscribe=One-Click");
});

test("429 errors preserve Retry-After for queue backoff", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ message: "rate limited" }), {
      status: 429,
      headers: { "Retry-After": "3" },
    })) as typeof fetch;

  await assert.rejects(
    new ResendEmailProvider("test-key").send(input),
    (error: unknown) =>
      error instanceof ProviderThrottleError && error.retryAfterMs === 3000
  );
});

test("invalid credentials are permanent failures", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ message: "invalid api key" }), {
      status: 401,
    })) as typeof fetch;

  await assert.rejects(
    new ResendEmailProvider("test-key").send(input),
    PermanentProviderError
  );
});

test("invalid recipient addresses are permanent provider failures", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ message: "Invalid `to` field" }), {
      status: 422,
    })) as typeof fetch;

  await assert.rejects(
    new ResendEmailProvider("test-key").send({ ...input, to: "invalid-recipient" }),
    PermanentProviderError
  );
});

test("server errors are retryable", async () => {
  globalThis.fetch = (async () => new Response("temporary", { status: 503 })) as typeof fetch;

  await assert.rejects(
    new ResendEmailProvider("test-key").send(input),
    RetryableProviderError
  );
});

test("network errors and concurrent idempotent requests are retryable", async () => {
  globalThis.fetch = (async () => { throw new TypeError("connection reset"); }) as typeof fetch;
  await assert.rejects(new ResendEmailProvider("test-key").send(input), RetryableProviderError);

  globalThis.fetch = (async () => new Response(JSON.stringify({ name: "concurrent_idempotent_requests" }), {
    status: 409,
    headers: { "Content-Type": "application/json" },
  })) as typeof fetch;
  await assert.rejects(new ResendEmailProvider("test-key").send(input), RetryableProviderError);
});
