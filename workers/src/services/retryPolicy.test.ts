import assert from "node:assert/strict";
import { test } from "node:test";
import { ProviderThrottleError } from "../types/error.ts";
import { emailBackoffDelay } from "./retryPolicy.ts";

test("permanent input and provider errors stop retrying", () => {
  assert.equal(emailBackoffDelay(1, Object.assign(new Error("bad input"), { name: "InvalidEmailDataError" })), -1);
  assert.equal(emailBackoffDelay(2, Object.assign(new Error("unauthorized"), { name: "PermanentProviderError" })), -1);
});

test("temporary errors use exponential backoff", () => {
  const error = new Error("temporary provider outage");
  assert.equal(emailBackoffDelay(1, error), 1000);
  assert.equal(emailBackoffDelay(3, error), 4000);
});

test("throttle errors honor Retry-After and otherwise use a five-second minimum", () => {
  assert.equal(emailBackoffDelay(1, new ProviderThrottleError("rate limited", 7000)), 7000);
  assert.equal(emailBackoffDelay(1, new ProviderThrottleError("rate limited")), 5000);
  assert.equal(emailBackoffDelay(3, new ProviderThrottleError("rate limited")), 8000);
});
