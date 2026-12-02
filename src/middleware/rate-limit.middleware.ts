import type { RequestHandler } from "express";
import { HttpError } from "../utils/http-error.js";

type RateLimitOptions = {
  windowMs: number;
  maxRequests: number;
  message?: string;
};

function createRateLimit(options: RateLimitOptions): RequestHandler {
  const hits = new Map<string, number[]>();
  const message = options.message ?? "Too many requests";

  return (req, _res, next) => {
    const now = Date.now();
    const key = req.ip || "unknown";
    const recent = (hits.get(key) ?? []).filter((at) => now - at < options.windowMs);

    if (recent.length >= options.maxRequests) {
      next(new HttpError(429, message));
      return;
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
}

/** Protects AI-backed routes from burst traffic. */
export const aiRateLimit = createRateLimit({
  windowMs: 60_000,
  maxRequests: 30,
});

/**
 * Stricter limit for login: slows password-guessing from one IP.
 * 10 attempts / 15 minutes (successful or not).
 */
export const loginRateLimit = createRateLimit({
  windowMs: 15 * 60_000,
  maxRequests: 10,
  message: "Too many login attempts. Try again later.",
});

/** Limits password-reset email spam / token flooding from one IP. */
export const forgotPasswordRateLimit = createRateLimit({
  windowMs: 15 * 60_000,
  maxRequests: 5,
  message: "Too many password reset attempts. Try again later.",
});

/** Limits verification-email spam from one IP. */
export const resendVerificationRateLimit = createRateLimit({
  windowMs: 15 * 60_000,
  maxRequests: 5,
  message: "Too many verification email attempts. Try again later.",
});
