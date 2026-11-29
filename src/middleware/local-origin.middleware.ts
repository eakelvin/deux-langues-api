import type { RequestHandler } from "express";
import { HttpError } from "../utils/http-error.js";

const localOrigin = /^https?:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/;

export function isLocalOrigin(origin: string | undefined): boolean {
  return origin === undefined || localOrigin.test(origin);
}

export const requireLocalOrigin: RequestHandler = (req, _res, next) => {
  const origin = req.header("origin");
  if (!isLocalOrigin(origin)) {
    next(new HttpError(403, "Origin is not allowed"));
    return;
  }
  next();
};
