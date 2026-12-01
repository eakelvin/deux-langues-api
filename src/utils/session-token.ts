import { createHash, randomBytes } from "node:crypto";

/** 32 random bytes as base64url — this is what goes in the HTTP-only cookie. */
export function createSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** SHA-256 hex digest — this is what we store and look up in Postgres. */
export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}
