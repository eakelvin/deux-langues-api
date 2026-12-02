import type { RequestHandler } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { sessions, users } from "../db/schema.js";
import { authService, toPublicUser } from "../services/auth.service.js";
import {
  clearSessionCookie,
  isSessionExpired,
  SESSION_COOKIE_NAME,
  setSessionCookie,
} from "../utils/session-cookie.js";
import { hashSessionToken } from "../utils/session-token.js";
import { HttpError } from "../utils/http-error.js";

/**
 * Gate for protected routes: valid session cookie → `req.user`, otherwise 401.
 * Expired sessions are deleted. Near-expiry sessions are rotated (new token + TTL).
 */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof token !== "string" || token.length === 0) {
    throw new HttpError(401, "Authentication required");
  }

  const tokenHash = hashSessionToken(token);
  const [session] = await db
    .select()
    .from(sessions)
    .where(eq(sessions.tokenHash, tokenHash))
    .limit(1);

  if (!session) {
    clearSessionCookie(res);
    throw new HttpError(401, "Authentication required");
  }

  if (isSessionExpired(session.expiresAt)) {
    await db.delete(sessions).where(eq(sessions.id, session.id));
    clearSessionCookie(res);
    throw new HttpError(401, "Authentication required");
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user) {
    await db.delete(sessions).where(eq(sessions.id, session.id));
    clearSessionCookie(res);
    throw new HttpError(401, "Authentication required");
  }

  const renewedToken = await authService.renewSessionIfNeeded(session);
  if (renewedToken) {
    setSessionCookie(res, renewedToken);
  }

  req.user = toPublicUser(user);
  req.sessionId = session.id;
  next();
};
