import "dotenv/config";
import express, { Express } from "express";
import { errorHandler } from "./middlewares/error.middleware";
import { rateLimit } from "./middlewares/rateLimit.middleware";
import { corsMiddleware } from "./middlewares/cors.middleware";
import { securityHeaders } from "./middlewares/securityHeaders.middleware";
import { requestLoggingMiddleware } from "./middlewares/requestLogging.middleware";
import { resendWebhookController } from "./controllers/resendWebhook.controller";
import authRouter from "./routes/auth.routes";
import analyticsRouter from "./routes/analytics.routes";
import campaignRouter from "./routes/campaign.routes";
import healthRouter from "./routes/health.routes";
import emailJobsRouter from "./routes/emailJobs.routes";
import leadRouter from "./routes/lead.routes";
import {
  showUnsubscribeController,
  unsubscribeController,
} from "./controllers/unsubscribe.controller";

const app: Express = express();

app.set("trust proxy", 1);
app.use(requestLoggingMiddleware);
app.use(securityHeaders);
app.use(corsMiddleware);
// Resend signs the exact request bytes, so this endpoint must run before JSON parsing.
app.post(
  "/webhooks/resend",
  express.raw({ type: "application/json", limit: "256kb" }),
  rateLimit,
  resendWebhookController
);
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));
app.use(healthRouter);
app.use(rateLimit);

app.use("/auth", authRouter);
app.use("/analytics", analyticsRouter);
app.use("/campaigns", campaignRouter);
app.use("/leads", leadRouter);
app.use("/email-jobs", emailJobsRouter);
app.get("/unsubscribe", showUnsubscribeController);
app.post("/unsubscribe", unsubscribeController);
app.use(errorHandler);

export { app };
