import type { RequestHandler } from "express";
import { HttpError } from "../utils/http-error.js";
import { isAllowedFrontendOrigin } from "./local-origin.middleware.js";

const unsafeMethod = /^(POST|PUT|PATCH|DELETE)$/i;

function originFromReferer(referer: string | undefined): string | undefined {
  if (!referer) return undefined;
  try {
    return new URL(referer).origin;
  } catch {
    return undefined;
  }
}

/**
 * CSRF defense for cookie-authenticated browser clients.
 *
 * Cross-site attackers can trigger requests that include our session cookie, but they
 * cannot set a forged Origin to a value we allow. Mutating requests must therefore
 * present an allowed Origin (Referer used as a fallback).
 *
 * Fits this deployment: allowlisted SPA origins (localhost + Vercel) with credentials.
 * Cookie SameSite (Lax locally / None+Secure in production) is additional defense in depth.
 */
export const requireCsrfOrigin: RequestHandler = (req, _res, next) => {
  if (!unsafeMethod.test(req.method)) {
    next();
    return;
  }

  const origin = req.header("origin") ?? originFromReferer(req.header("referer"));
  if (!origin || !isAllowedFrontendOrigin(origin)) {
    next(new HttpError(403, "CSRF check failed"));
    return;
  }

  next();
};
