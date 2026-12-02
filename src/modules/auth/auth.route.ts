import { Router } from "express";
import { authController } from "./auth.controller";
import validateRequest from "../../middleware/validateRequest";
import { signupSchema } from "./auth.validation";

const router = Router();

// /api/v1/auth/signup
router.post(
  "/signup",
  validateRequest({ body: signupSchema }),
  authController.signupUser,
);

export const authRoute = router;
