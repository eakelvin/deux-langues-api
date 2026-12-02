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

const forgotPasswordSchema = z.object({
  email: z.string().trim().email().max(255),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1).max(2048),
  password: z.string().min(8).max(128),
});

const verifyEmailSchema = z.object({
  token: z.string().min(1).max(2048),
});

const resendVerificationSchema = z.object({
  email: z.string().trim().email().max(255),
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

  const userAgentHeader = req.header("user-agent");
  const { user, sessionToken } = await authService.login({
    ...parsed.data,
    ip: req.ip ?? null,
    userAgent: userAgentHeader ? userAgentHeader.slice(0, 512) : null,
  });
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

export const forgotPassword: RequestHandler = async (req, res) => {
  const parsed = forgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid email");
  }

  const result = await authService.forgotPassword(parsed.data);
  res.json(result);
};

export const resetPassword: RequestHandler = async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid token or password");
  }

  const result = await authService.resetPassword(parsed.data);
  clearSessionCookie(res);
  res.json(result);
};

export const verifyEmail: RequestHandler = async (req, res) => {
  const parsed = verifyEmailSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid verification token");
  }

  const result = await authService.verifyEmail(parsed.data);
  res.json(result);
};

export const resendVerification: RequestHandler = async (req, res) => {
  const parsed = resendVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    throw new HttpError(400, "Invalid email");
  }

  const result = await authService.resendVerification(parsed.data);
  res.json(result);
};

function requireSessionContext(req: { user?: { id: string }; sessionId?: string }) {
  if (!req.user || !req.sessionId) {
    throw new HttpError(401, "Authentication required");
  }
  return { userId: req.user.id, sessionId: req.sessionId };
}

export const listSessions: RequestHandler = async (req, res) => {
  const { userId, sessionId } = requireSessionContext(req);
  const sessions = await authService.listSessions(userId, sessionId);
  res.json({ sessions });
};

export const revokeSession: RequestHandler = async (req, res) => {
  const { userId, sessionId: currentSessionId } = requireSessionContext(req);
  const sessionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const parsedId = z.uuid().safeParse(sessionId);
  if (!parsedId.success) {
    throw new HttpError(400, "Invalid session id");
  }

  const { revokedCurrent } = await authService.revokeSession(
    userId,
    parsedId.data,
    currentSessionId,
  );

  if (revokedCurrent) {
    clearSessionCookie(res);
  }

  res.json({ message: revokedCurrent ? "Logged out" : "Session revoked" });
};

export const revokeOtherSessions: RequestHandler = async (req, res) => {
  const { userId, sessionId } = requireSessionContext(req);
  const result = await authService.revokeOtherSessions(userId, sessionId);
  res.json({ message: "Other sessions revoked", ...result });
};
