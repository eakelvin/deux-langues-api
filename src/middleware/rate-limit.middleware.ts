import type { RequestHandler } from "express";
import { HttpError } from "../utils/http-error.js";

const windowMs = 60_000;
const maxRequests = 30;

const hits = new Map<string, number[]>();

export const aiRateLimit: RequestHandler = (req, _res, next) => {
  const now = Date.now();
  const key = req.ip || "unknown";
  const recent = (hits.get(key) ?? []).filter((at) => now - at < windowMs);

  if (recent.length >= maxRequests) {
    next(new HttpError(429, "Too many requests"));
    return;
  }

  recent.push(now);
  hits.set(key, recent);
  next();
};
