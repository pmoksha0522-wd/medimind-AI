
import express from "express";

import {
  registerUser,
  loginUser,
  getMe,
  generateVerificationCode,
  verifyCode,
  resendVerificationCode
} from "../controllers/authController.js";

import { protect } from "../middleware/authMiddleware.js";
import { protectVerification } from "../middleware/verificationMiddleware.js";

const router = express.Router();

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get("/me", protect, getMe);

// Verification routes - require temporary or permanent token
router.post("/generate-code", protectVerification, generateVerificationCode);
router.post("/verify-code", protectVerification, verifyCode);
router.post("/resend-code", protectVerification, resendVerificationCode);

export default router;
