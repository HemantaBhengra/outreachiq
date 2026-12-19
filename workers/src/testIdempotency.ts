import "dotenv/config";
import assert from "node:assert/strict";
import { prisma } from "./lib/prisma";
import {
  claimEmailDelivery,
  markEmailFailed,
  markEmailSent,
} from "./services/idempotency.service";

async function runIdempotencyTests() {
  const campaignId = `test-cmp-${Date.now()}`;
  const email = "duplicate-check@example.com";
  const idempotencyKey = `${campaignId}:${email}`;

  try {
    // 1. First claim succeeds
    const first = await claimEmailDelivery({
      idempotencyKey,
      campaignId,
      email,
    });
    assert.deepEqual(first, { claimed: true });
    console.log("1. First claim succeeded:", first);

    // 2. Concurrent duplicate while processing is skipped
    const whileProcessing = await claimEmailDelivery({
      idempotencyKey,
      campaignId,
      email,
    });
    assert.deepEqual(whileProcessing, {
      claimed: false,
      reason: "already_processing",
    });
    console.log("2. Duplicate while processing skipped:", whileProcessing);

    // 3. Mark failed, then retry reclaims atomically
    await markEmailFailed(idempotencyKey);
    const retryAfterFail = await claimEmailDelivery({
      idempotencyKey,
      campaignId,
      email,
    });
    assert.deepEqual(retryAfterFail, { claimed: true });
    console.log("3. Retry after failure reclaimed:", retryAfterFail);

    // 4. Stale processing reclaim (simulate staleAfterMs = 0)
    await new Promise((r) => setTimeout(r, 20));
    const staleReclaim = await claimEmailDelivery({
      idempotencyKey,
      campaignId,
      email,
      staleAfterMs: 1,
    });
    assert.deepEqual(staleReclaim, { claimed: true });
    console.log("4. Stale processing record reclaimed:", staleReclaim);

    // 5. Mark sent, then duplicate is skipped with already_sent
    await markEmailSent(idempotencyKey);
    const afterSent = await claimEmailDelivery({
      idempotencyKey,
      campaignId,
      email,
    });
    assert.deepEqual(afterSent, { claimed: false, reason: "already_sent" });
    console.log("5. Duplicate after sent skipped:", afterSent);

    // 6. Verify exactly 1 EmailDelivery row exists in PostgreSQL
    const rows = await prisma.emailDelivery.findMany({
      where: { idempotencyKey },
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, "sent");
    assert.ok(rows[0].sentAt !== null);
    console.log("6. Verified single EmailDelivery row with status='sent'");

    console.log("\nAll Day 3 idempotency assertions passed!");
  } finally {
    await prisma.emailDelivery.deleteMany({ where: { idempotencyKey } });
    await prisma.$disconnect();
  }
}

runIdempotencyTests().catch((err) => {
  console.error("Idempotency test failed:", err);
  process.exit(1);
});
