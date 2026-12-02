import { Router } from "express";
import {
  forgotPassword,
  listSessions,
  login,
  logout,
  me,
  register,
  resendVerification,
  resetPassword,
  revokeOtherSessions,
  revokeSession,
  verifyEmail,
} from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  forgotPasswordRateLimit,
  loginRateLimit,
  resendVerificationRateLimit,
} from "../middleware/rate-limit.middleware.js";

export const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", loginRateLimit, login);
authRouter.get("/me", requireAuth, me);
authRouter.post("/logout", logout);
authRouter.post("/forgot-password", forgotPasswordRateLimit, forgotPassword);
authRouter.post("/reset-password", resetPassword);
authRouter.post("/verify-email", verifyEmail);
authRouter.post("/resend-verification", resendVerificationRateLimit, resendVerification);
authRouter.get("/sessions", requireAuth, listSessions);
authRouter.delete("/sessions/:id", requireAuth, revokeSession);
authRouter.post("/sessions/revoke-others", requireAuth, revokeOtherSessions);
