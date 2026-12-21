import { Router } from "express";
import { authController } from "../controllers/auth.controller";
import { authMiddleware } from "../middlewares/auth.middleware";
import { authRateLimit } from "../middlewares/rateLimit.middleware";
import { validate } from "../middlewares/validate.middleware";
import { loginSchema, signupSchema } from "../validators/auth.validator";

const router = Router();

router.post("/signup", authRateLimit, validate(signupSchema), authController.signup);
router.post("/login", authRateLimit, validate(loginSchema), authController.login);
router.get("/me", authMiddleware, authController.me);
router.post("/logout", authRateLimit, authMiddleware, authController.logout);

export default router;
