import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { BadRequestError } from "../utils/errors";
import { processResendWebhook } from "../services/resendWebhook.service";

export const resendWebhookController = asyncHandler(async (req: Request, res: Response) => {
  if (!Buffer.isBuffer(req.body)) throw new BadRequestError("Invalid webhook payload");
  const result = await processResendWebhook(req.body, req.headers);
  res.status(200).json({ received: true, ...result });
});
