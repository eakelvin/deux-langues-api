import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

export const SESSION_COOKIE_NAME = "session";

/** 7 days — also used as the session row `expires_at` and cookie `maxAge`. */
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7;

/**
 * Shared attributes for set + clear. Must stay identical or browsers keep the cookie.
 * - httpOnly: not readable from JavaScript (mitigates XSS token theft)
 * - secure: HTTPS-only in production
 * - sameSite=lax: sent on top-level GETs; blocked on most cross-site POSTs
 * - path=/: available to all API routes; no `domain` ⇒ host-only
 */
function sessionCookieBaseOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
  };
}

export function sessionCookieOptions(): CookieOptions {
  return {
    ...sessionCookieBaseOptions(),
    maxAge: SESSION_TTL_MS,
  };
}

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions());
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, sessionCookieBaseOptions());
}
