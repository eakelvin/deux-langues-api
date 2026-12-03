import type { CookieOptions, Response } from "express";
import { env } from "../config/env.js";

export const SESSION_COOKIE_NAME = "session";

/** Absolute lifetime from login — cookie maxAge and DB expires_at stay in sync. */
export const SESSION_TTL_MS = env.sessionTtlMs;

export function sessionExpiresAt(now = Date.now()): Date {
  return new Date(now + SESSION_TTL_MS);
}

export function isSessionExpired(expiresAt: Date, now = Date.now()): boolean {
  return expiresAt.getTime() <= now;
}

/** Renew when less than half the TTL remains — sliding lifetime without rotating every request. */
export function shouldRenewSession(expiresAt: Date, now = Date.now()): boolean {
  return expiresAt.getTime() - now <= SESSION_TTL_MS / 2;
}

/**
 * Shared attributes for set + clear. Must stay identical or browsers keep the cookie.
 * - httpOnly: not readable from JavaScript (mitigates XSS token theft)
 * - production: Secure + SameSite=None so https://deux-langues.vercel.app can use the API cookie cross-site
 * - development: SameSite=Lax on localhost HTTP
 * - path=/: available to all API routes; no `domain` ⇒ host-only
 */
function sessionCookieBaseOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? "none" : "lax",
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
