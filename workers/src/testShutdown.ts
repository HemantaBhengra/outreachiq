import "dotenv/config";
import { shutdown } from "./lib/shutdown";

async function testGracefulShutdown() {
  console.log("Testing graceful shutdown (first signal)...");
  await shutdown("SIGTERM", { exitProcess: false, timeoutMs: 5000 });

  console.log("Testing duplicate signal idempotency (second signal)...");
  await shutdown("SIGINT", { exitProcess: false, timeoutMs: 5000 });

  console.log("Graceful shutdown test passed!");
}

testGracefulShutdown().catch((err) => {
  console.error("Shutdown test failed:", err);
  process.exit(1);
});
