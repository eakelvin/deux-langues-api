import type { RequestHandler } from "express";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { sessions, users } from "../db/schema.js";
import { toPublicUser } from "../services/auth.service.js";
import { clearSessionCookie, SESSION_COOKIE_NAME } from "../utils/session-cookie.js";
import { hashSessionToken } from "../utils/session-token.js";
import { HttpError } from "../utils/http-error.js";

/**
 * Gate for protected routes: valid session cookie → `req.user`, otherwise 401.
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

  if (!session || session.expiresAt.getTime() <= Date.now()) {
    clearSessionCookie(res);
    throw new HttpError(401, "Authentication required");
  }

  const [user] = await db.select().from(users).where(eq(users.id, session.userId)).limit(1);
  if (!user) {
    clearSessionCookie(res);
    throw new HttpError(401, "Authentication required");
  }

  req.user = toPublicUser(user);
  next();
};
