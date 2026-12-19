import "dotenv/config";
import assert from "node:assert/strict";
import { workerEnv } from "./config/env";
import { prisma } from "./lib/prisma";
import { claimEmailDelivery, markEmailSent } from "./services/idempotency.service";

async function runConcurrencyTest() {
  const campaignId = `race-cmp-${Date.now()}`;
  const email = "concurrent-race@example.com";
  const idempotencyKey = `${campaignId}:${email}`;
  const parallelWorkers = 10;

  try {
    console.log("Worker env configuration:", workerEnv);

    // Fire 10 concurrent claims simultaneously for the exact same idempotencyKey
    const results = await Promise.all(
      Array.from({ length: parallelWorkers }, () =>
        claimEmailDelivery({ idempotencyKey, campaignId, email })
      )
    );

    const claimedCount = results.filter((r) => r.claimed).length;
    const skippedCount = results.filter((r) => !r.claimed).length;

    assert.equal(
      claimedCount,
      1,
      `Expected exactly 1 worker to claim, got ${claimedCount}`
    );
    assert.equal(
      skippedCount,
      parallelWorkers - 1,
      `Expected ${parallelWorkers - 1} workers to skip, got ${skippedCount}`
    );

    await markEmailSent(idempotencyKey);

    const rows = await prisma.emailDelivery.findMany({
      where: { idempotencyKey },
    });
    assert.equal(rows.length, 1);
    assert.equal(rows[0].status, "sent");

    console.log(
      `Parallel race test passed: ${claimedCount} claimed, ${skippedCount} skipped, 1 DB row.`
    );
  } finally {
    await prisma.emailDelivery.deleteMany({ where: { idempotencyKey } });
    await prisma.$disconnect();
  }
}

runConcurrencyTest().catch((err) => {
  console.error("Concurrency test failed:", err);
  process.exit(1);
});
