import { Router } from "express";
import { campaignController } from "../controllers/campaign.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createCampaignSchema,
  updateCampaignSchema,
  updateCampaignStatusSchema,
} from "../validators/campaign.validator";

const router = Router();

router.post(
  "/",
  authMiddleware,
  validate(createCampaignSchema),
  campaignController.create
);
router.get("/", authMiddleware, campaignController.getAll);
router.get("/:id", authMiddleware, campaignController.getById);
router.put(
  "/:id",
  authMiddleware,
  validate(updateCampaignSchema),
  campaignController.update
);
router.patch(
  "/:id",
  authMiddleware,
  validate(updateCampaignSchema),
  campaignController.update
);
router.patch(
  "/:id/status",
  authMiddleware,
  validate(updateCampaignStatusSchema),
  campaignController.updateStatus
);
router.post("/:id/launch", authMiddleware, campaignController.launch);
router.post("/:id/pause", authMiddleware, campaignController.pause);
router.post("/:id/resume", authMiddleware, campaignController.resume);
router.get("/:id/stats", authMiddleware, campaignController.stats);
router.delete("/:id", authMiddleware, campaignController.delete);

export default router;
