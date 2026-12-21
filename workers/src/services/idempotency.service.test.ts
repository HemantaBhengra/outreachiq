import assert from "node:assert/strict";
import { test } from "node:test";
import { EmailDeliveryIdempotencyService } from "./idempotency.core.ts";

function duplicateKeyError() {
  return Object.assign(new Error("duplicate"), { code: "P2002" });
}

function serviceWith(overrides: Record<string, unknown> = {}) {
  const deliveries = {
    create: async () => undefined,
    findUnique: async () => null,
    updateMany: async () => ({ count: 0 }),
    update: async () => ({}),
    ...overrides,
  };
  return new EmailDeliveryIdempotencyService(deliveries as never);
}

const claim = {
  idempotencyKey: "campaign-1:person@example.com",
  campaignId: "campaign-1",
  email: "person@example.com",
};

test("creates a processing claim when the idempotency key is new", async () => {
  let createArgs: unknown;
  const service = serviceWith({ create: async (args: unknown) => { createArgs = args; } });

  assert.deepEqual(await service.claim(claim), { claimed: true });
  assert.deepEqual(createArgs, { data: { ...claim, status: "processing" } });
});

test("skips an already accepted delivery", async () => {
  const service = serviceWith({
    create: async () => { throw duplicateKeyError(); },
    findUnique: async () => ({ status: "accepted" }),
  });

  assert.deepEqual(await service.claim(claim), { claimed: false, reason: "already_sent" });
});

test("does not reclaim a fresh processing delivery", async () => {
  const service = serviceWith({
    create: async () => { throw duplicateKeyError(); },
    findUnique: async () => ({ status: "processing", updatedAt: new Date() }),
  });

  assert.deepEqual(await service.claim(claim), { claimed: false, reason: "already_processing" });
});

test("atomically reclaims a stale processing delivery", async () => {
  const updatedAt = new Date(Date.now() - 10_000);
  let updateArgs: unknown;
  const service = serviceWith({
    create: async () => { throw duplicateKeyError(); },
    findUnique: async () => ({ status: "processing", updatedAt }),
    updateMany: async (args: unknown) => { updateArgs = args; return { count: 1 }; },
  });

  assert.deepEqual(await service.claim({ ...claim, staleAfterMs: 1000 }), { claimed: true });
  assert.deepEqual(updateArgs, {
    where: { idempotencyKey: claim.idempotencyKey, status: "processing", updatedAt },
    data: { status: "processing", updatedAt: (updateArgs as { data: { updatedAt: Date } }).data.updatedAt },
  });
});

test("does not treat database failures unrelated to uniqueness as duplicates", async () => {
  const databaseError = new Error("database unavailable");
  const service = serviceWith({ create: async () => { throw databaseError; } });
  await assert.rejects(service.claim(claim), databaseError);
});
