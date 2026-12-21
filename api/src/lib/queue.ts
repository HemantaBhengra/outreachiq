import Queue from "bull";

const host = process.env.REDIS_HOST || "localhost";
const port = Number.parseInt(process.env.REDIS_PORT || "6379", 10) || 6379;

export interface EmailJobPayload {
  email: string;
  campaignId: string;
  subject: string;
  body: string;
  leadId?: string;
}

export const emailQueue = new Queue<EmailJobPayload>("emails", {
  redis: {
    host,
    port,
  },
});

export const failedEmailsQueue = new Queue<EmailJobPayload & {
  originalJobId?: string;
  error?: string;
  failedAt?: string;
}>("failed-emails", {
  redis: { host, port },
});
