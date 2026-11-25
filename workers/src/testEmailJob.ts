
import { emailQueue } from "./lib/queue";

async function main() { 
  try {
    const job = await emailQueue.add(
      {
        email: "temporary-test@example.com",
        campaignId: "campaign-001",
        subject: "Retry test",
        body: "Testing retries",
        forceFailure: true,
      },
      {
        attempts: 3,
        backoff: {
          type: "custom",
        },
      }
    );

    console.log("Email job added:", job.id);
  } catch (error) {
    console.error("Failed to add email job:", error);
  } finally {
    await emailQueue.close();
  }
}

main().catch(console.error);
