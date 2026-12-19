import { workerEnv } from "../config/env";
import { emailQueue, failedEmailsQueue } from "../lib/queue";
import {
  claimEmailDelivery,
  markEmailFailed,
  markEmailSent,
} from "../services/idempotency.service";
import { InvalidEmailDataError, ProviderThrottleError } from "../types/error";

function validateEmailData(
  email: string,
  campaignId: string,
  subject: string,
  body: string
) {
  if (!email || !campaignId || !subject || !body) {
    throw new InvalidEmailDataError("Invalid email data");
  }
}

emailQueue.process(workerEnv.EMAIL_WORKER_CONCURRENCY, async (job) => {
  const { email, campaignId, subject, body, forceFailure, simulateThrottle } =
    job.data;

  validateEmailData(email, campaignId, subject, body);

  const normalizedEmail = email.trim().toLowerCase();
  const idempotencyKey = `${campaignId}:${normalizedEmail}`;

  const claim = await claimEmailDelivery({
    idempotencyKey,
    campaignId,
    email: normalizedEmail,
  });

  if (!claim.claimed) {
    console.log(
      `Skipped duplicate email job ${job.id} (${idempotencyKey}): ${claim.reason}`
    );
    return {
      skipped: true,
      reason: claim.reason,
      email: normalizedEmail,
      campaignId,
    };
  }

  try {
    // Simulated email send (will be replaced by real provider in Phase 4)
    await new Promise((resolve) => setTimeout(resolve, 1000));

    if (simulateThrottle) {
      throw new ProviderThrottleError(
        "SMTP/Provider rate limit exceeded (429)",
        5000
      );
    }

    if (forceFailure) {
      throw new Error("Simulated email delivery failure");
    }

    await markEmailSent(idempotencyKey);
    return { success: true, email: normalizedEmail, campaignId };
  } catch (error) {
    await markEmailFailed(idempotencyKey);

    if (error instanceof InvalidEmailDataError) {
      console.error("Permanent validation error:", error.message);
    } else if (error instanceof ProviderThrottleError) {
      console.warn("Provider throttled job:", error.message);
    } else {
      console.error("Email processing error:", error);
    }
    throw error;
  }
});

emailQueue.on("completed", (job, result) => {
  console.log("completed:job.id", job.id, result);
});

emailQueue.on("stalled", (job) => {
  console.warn(`Stalled job detected: ${job.id} (${job.data?.email ?? "unknown"})`);
});

emailQueue.on("error", (error) => {
  console.error("Email queue connection error:", error.message);
});

emailQueue.on("failed", async (job, err) => {
  console.log("Failed job ID:", job?.id);
  console.log("Attempts made:", job?.attemptsMade);
  console.log("Error:", err?.message);

  if (
    job &&
    job.opts.attempts !== undefined &&
    job.attemptsMade >= job.opts.attempts
  ) {
    console.log("Final failure — recovery required");
    try {
      await failedEmailsQueue.add({
        originalJobId: job.id,
        email: job.data.email,
        subject: job.data.subject,
        body: job.data.body,
        campaignId: job.data.campaignId,
        error: err.message,
        failedAt: new Date().toISOString(),
      });

      console.log("Job successfully added to DLQ");
    } catch (error) {
      console.log(error);
      console.log(`originalJobId : ${job.id}`);
    }
  }
});
