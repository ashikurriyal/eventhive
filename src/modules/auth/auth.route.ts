import { Router } from "express";
import { authController } from "./auth.controller.js";
import validateRequest from "../../middleware/validateRequest.js";
import { loginSchema, signupSchema } from "./auth.validation.js";

const router = Router();

// /api/v1/auth/signup
router.post(
  "/signup",
  validateRequest({ body: signupSchema }),
  authController.signupUser,
);

// /api/v1/auth/login
router.post(
  "/login",
  validateRequest({ body: loginSchema }),
  authController.loginUser,
);

export const authRoute = router;
