import type { RequestHandler } from "express";
import { z } from "zod";
import { authService } from "../services/auth.service.js";
import { clearSessionCookie, SESSION_COOKIE_NAME, setSessionCookie } from "../utils/session-cookie.js";
import { HttpError } from "../utils/http-error.js";

const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z.string().min(1).max(128),
});

export const register: RequestHandler = async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid name, email, or password");
  }

  const user = await authService.register(parsed.data);
  res.status(201).json({ user });
};

export const login: RequestHandler = async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid email or password");
  }

  const { user, sessionToken } = await authService.login(parsed.data);
  setSessionCookie(res, sessionToken);
  res.json({ user });
};

/** Requires `requireAuth` — identity already loaded onto `req.user`. */
export const me: RequestHandler = async (req, res) => {
  if (!req.user) {
    throw new HttpError(401, "Authentication required");
  }
  res.json({ user: req.user });
};

/** Idempotent: deletes the DB session when a cookie is present, always clears the cookie. */
export const logout: RequestHandler = async (req, res) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  await authService.logout(typeof token === "string" ? token : undefined);
  clearSessionCookie(res);
  res.json({ message: "Logged out" });
};
