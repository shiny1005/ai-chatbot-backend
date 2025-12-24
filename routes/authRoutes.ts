import express from "express";
import {
  register,
  login,
  getMe,
  logout,
} from "../controllers/authController";
import { authenticate } from "../middleware/auth";
import { authLimiter } from "../middleware/rateLimiter";
import { validate } from "../utils/validation";
import { registerSchema, loginSchema } from "../utils/validation";

const router = express.Router();

// Public routes
router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  register
);

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  login
);

// Protected routes
router.get("/me", authenticate, getMe);
router.post("/logout", authenticate, logout);

export default router;

