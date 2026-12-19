import express, { Express } from "express";
import { errorHandler } from "./middlewares/error.middleware";
import { rateLimit } from "./middlewares/rateLimit.middleware";
import authRouter from "./routes/auth.routes";
import campaignRouter from "./routes/campaign.routes";
import healthRouter from "./routes/health.routes";
import leadRouter from "./routes/lead.routes";

const app: Express = express();

app.use(express.json());
app.use(healthRouter);
app.use(rateLimit);

app.use("/auth", authRouter);
app.use("/campaigns", campaignRouter);
app.use("/leads", leadRouter);
app.use(errorHandler);

export { app };
