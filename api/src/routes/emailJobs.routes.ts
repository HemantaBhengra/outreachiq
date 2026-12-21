import { Router } from "express";
import { emailJobsController } from "../controllers/emailJobs.controller";
import { authMiddleware } from "../middlewares/auth.middleware";

const router = Router();
router.use(authMiddleware);
router.get("/", emailJobsController.list);
router.get("/retries", emailJobsController.retries);
router.get("/dlq", emailJobsController.deadLetterQueue);
router.post("/dlq/:id/recover", emailJobsController.recoverDeadLetter);
router.post("/:id/retry", emailJobsController.retry);

export default router;
