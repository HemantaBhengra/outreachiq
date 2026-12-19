import { Router } from "express";
import { leadController } from "../controllers/lead.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createLeadSchema,
  importLeadsSchema,
  updateLeadSchema,
} from "../validators/lead.validator";

const router = Router();

router.post(
  "/",
  authMiddleware,
  validate(createLeadSchema),
  leadController.create
);
router.post(
  "/import",
  authMiddleware,
  validate(importLeadsSchema),
  leadController.importCsv
);
router.get("/", authMiddleware, leadController.getAll);
router.get("/:id", authMiddleware, leadController.getById);
router.put(
  "/:id",
  authMiddleware,
  validate(updateLeadSchema),
  leadController.update
);
router.patch(
  "/:id",
  authMiddleware,
  validate(updateLeadSchema),
  leadController.update
);
router.delete("/:id", authMiddleware, leadController.delete);

export default router;
