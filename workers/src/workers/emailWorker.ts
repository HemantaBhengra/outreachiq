import { workerEnv } from "../config/env";
import { emailQueue, failedEmailsQueue } from "../lib/queue";
import { prisma } from "../lib/prisma";
import {
  claimEmailDelivery,
  markEmailAccepted,
  markEmailFailed,
  markEmailSuppressed,
  markEmailSent,
} from "../services/idempotency.service";
import { InvalidEmailDataError, ProviderThrottleError } from "../types/error";
import {
  PermanentProviderError,
  ResendEmailProvider,
  RetryableProviderError,
} from "../services/emailProvider.service";
import { createUnsubscribeToken } from "../services/unsubscribeToken.service";
import { log } from "../lib/logger";
import { recordJobAttempt } from "../lib/metrics";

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

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/\r?\n/g, "<br>");
}

async function hasCurrentConsent(leadId: string, email: string): Promise<boolean> {
  const [lead, suppression] = await Promise.all([
    prisma.lead.findUnique({
      where: { id: leadId },
      select: { email: true, consentAt: true, consentSource: true },
    }),
    prisma.suppressionList.findUnique({
      where: { email },
      select: { id: true },
    }),
  ]);
  return Boolean(
    lead?.consentAt &&
      lead.consentSource &&
      lead.email.trim().toLowerCase() === email &&
      !suppression
  );
}

emailQueue.process(workerEnv.EMAIL_WORKER_CONCURRENCY, async (job) => {
  const { email, campaignId, subject, body, leadId, forceFailure, simulateThrottle } =
    job.data;

  validateEmailData(email, campaignId, subject, body);

  const normalizedEmail = email.trim().toLowerCase();
  const idempotencyKey = `${campaignId}:${normalizedEmail}`;

  if (workerEnv.EMAIL_PROVIDER === "resend") {
    if (!leadId) {
      throw new InvalidEmailDataError("A lead ID is required for live email delivery");
    }
  }

  const claim = await claimEmailDelivery({
    idempotencyKey,
    campaignId,
    email: normalizedEmail,
  });

  if (!claim.claimed) {
    log("info", "email_job_skipped", {
      campaignId,
      reason: claim.reason,
    });
    return {
      skipped: true,
      reason: claim.reason,
      email: normalizedEmail,
      campaignId,
    };
  }

  try {
    let providerMessageId: string | undefined;
    if (workerEnv.EMAIL_PROVIDER === "resend") {
      if (!(await hasCurrentConsent(leadId as string, normalizedEmail))) {
        await markEmailSuppressed(idempotencyKey);
        log("warn", "email_job_suppressed", { campaignId });
        return { skipped: true, reason: "consent_or_suppression_check" };
      }
      const unsubscribeToken = createUnsubscribeToken(
        leadId as string,
        workerEnv.EMAIL_UNSUBSCRIBE_SECRET as string
      );
      const unsubscribeUrl = new URL("/unsubscribe", workerEnv.EMAIL_UNSUBSCRIBE_BASE_URL as string);
      unsubscribeUrl.searchParams.set("token", unsubscribeToken);
      const safeUrl = unsubscribeUrl.toString();
      const html = `${escapeHtml(body)}<hr><p>You are receiving this because you opted in to these emails. <a href="${safeUrl}">Unsubscribe</a></p>`;
      const result = await new ResendEmailProvider(
        workerEnv.RESEND_API_KEY as string
      ).send({
        from: workerEnv.EMAIL_FROM as string,
        to: normalizedEmail,
        subject,
        html,
        idempotencyKey,
        unsubscribeUrl: safeUrl,
      });
      providerMessageId = result.providerMessageId;
    } else {
      await new Promise((resolve) => setTimeout(resolve, 1000));
      if (simulateThrottle) {
        throw new ProviderThrottleError("Simulated provider rate limit", 5000);
      }
      if (forceFailure) throw new RetryableProviderError("Simulated email delivery failure");
    }

    if (providerMessageId) {
      await markEmailAccepted(idempotencyKey, providerMessageId);
      return {
        success: true,
        providerAccepted: true,
        email: normalizedEmail,
        campaignId,
        providerMessageId,
      };
    }
    await markEmailSent(idempotencyKey);
    return { success: true, email: normalizedEmail, campaignId };
  } catch (error) {
    await markEmailFailed(idempotencyKey);

    if (error instanceof InvalidEmailDataError || error instanceof PermanentProviderError) {
      log("error", "email_job_permanent_error", {
        campaignId,
        errorType: error.name,
      });
    } else if (error instanceof ProviderThrottleError) {
      log("warn", "email_provider_throttled", {
        campaignId,
        errorType: error.name,
      });
    } else {
      log("error", "email_job_processing_error", {
        campaignId,
        errorType: error instanceof Error ? error.name : "UnknownError",
      });
    }
    throw error;
  }
});

emailQueue.on("completed", (job, result) => {
  const durationMs = job.processedOn ? Date.now() - job.processedOn : 0;
  recordJobAttempt("completed", durationMs);
  log("info", "email_job_completed", {
    campaignId: job.data.campaignId,
    durationMs,
    skipped: result?.skipped === true,
  });
});

emailQueue.on("stalled", (job) => {
  log("warn", "email_job_stalled", { campaignId: job?.data?.campaignId });
});

emailQueue.on("error", (error) => {
  log("error", "email_queue_error", {
    errorType: error.name,
    errorCode: "code" in error && typeof error.code === "string" ? error.code : undefined,
  });
});

emailQueue.on("failed", async (job, err) => {
  const durationMs = job?.processedOn ? Date.now() - job.processedOn : 0;
  recordJobAttempt("failed", durationMs);
  log("error", "email_job_failed", {
    campaignId: job?.data?.campaignId,
    attemptsMade: job?.attemptsMade,
    errorType: err?.name || "UnknownError",
  });

  if (
    job &&
    ((job.opts.attempts !== undefined && job.attemptsMade >= job.opts.attempts) ||
      err.name === "PermanentProviderError" ||
      err.name === "InvalidEmailDataError")
  ) {
    log("error", "email_job_dead_lettering", {
      campaignId: job.data.campaignId,
      attemptsMade: job.attemptsMade,
    });
    try {
      await failedEmailsQueue.add({
        originalJobId: job.id,
        email: job.data.email,
        subject: job.data.subject,
        body: job.data.body,
        campaignId: job.data.campaignId,
        leadId: job.data.leadId,
        error: err.message,
        failedAt: new Date().toISOString(),
      });

      log("info", "email_job_added_to_dlq", { campaignId: job.data.campaignId });
    } catch (error) {
      log("error", "email_job_dlq_write_failed", {
        campaignId: job.data.campaignId,
        errorType: error instanceof Error ? error.name : "UnknownError",
      });
    }
  }
});
