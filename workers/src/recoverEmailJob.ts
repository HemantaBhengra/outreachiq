import { emailQueue, failedEmailsQueue } from "./lib/queue";
import { log } from "./lib/logger";

async function recoverEmailJobs() {
  const jobs = await failedEmailsQueue.getJobs(["waiting"]);

  log("info", "dlq_recovery_started", { jobsFound: jobs.length });

  for (const item of jobs) {
    try {
      await emailQueue.add(item.data);
      await item.remove();
      log("info", "dlq_job_requeued", { campaignId: item.data.campaignId });
    } catch (error) {
      log("error", "dlq_job_requeue_failed", {
        campaignId: item.data.campaignId,
        errorType: error instanceof Error ? error.name : "UnknownError",
      });
    }
  }
}

recoverEmailJobs().catch((error: unknown) => {
  log("error", "dlq_recovery_failed", {
    errorType: error instanceof Error ? error.name : "UnknownError",
  });
  process.exitCode = 1;
});
