import Queue from "bull";
import { getBullRedisOptions } from "./redisConfig";

const redisConfig = getBullRedisOptions();

export interface EmailJobPayload {
  email: string;
  campaignId: string;
  subject: string;
  body: string;
  leadId?: string;
}

export const emailQueue = new Queue<EmailJobPayload>("emails", {
  redis: redisConfig,
});

export const failedEmailsQueue = new Queue<EmailJobPayload & {
  originalJobId?: string;
  error?: string;
  failedAt?: string;
}>("failed-emails", {
  redis: redisConfig,
});
