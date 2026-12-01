import { Router } from "express";
import { login, logout, me, register } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { loginRateLimit } from "../middleware/rate-limit.middleware.js";

export const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", loginRateLimit, login);
authRouter.get("/me", requireAuth, me);
authRouter.post("/logout", logout);
