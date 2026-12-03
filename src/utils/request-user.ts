import type { Request } from "express";
import type { PublicUser } from "../services/auth.service.js";
import { HttpError } from "./http-error.js";

/** Identity from `requireAuth`. Throws 401 if the gate was skipped. */
export function requestUser(req: Request): PublicUser {
  if (!req.user) throw new HttpError(401, "Authentication required");
  return req.user;
}
