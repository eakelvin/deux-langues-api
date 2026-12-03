import type { RequestHandler } from "express";
import { env } from "../config/env.js";
import { HttpError } from "../utils/http-error.js";

/** True for missing Origin (e.g. curl) or an allowlisted frontend. */
export function isLocalOrigin(origin: string | undefined): boolean {
  return origin === undefined || isAllowedFrontendOrigin(origin);
}

/** Strict allowlist check used by CSRF and CORS credentialed browsers. */
export function isAllowedFrontendOrigin(origin: string): boolean {
  return env.allowedOrigins.has(origin);
}

export const requireLocalOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.header("origin");
  if (!isLocalOrigin(origin)) {
    next(new HttpError(403, "Origin is not allowed"));
    return;
  }
  next();
};
