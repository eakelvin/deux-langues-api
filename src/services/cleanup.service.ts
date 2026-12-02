import { lt } from "drizzle-orm";
import { db } from "../db/index.js";
import {
  emailVerificationTokens,
  passwordResetTokens,
  sessions,
} from "../db/schema.js";

export type CleanupResult = {
  sessions: number;
  passwordResetTokens: number;
  emailVerificationTokens: number;
};

/**
 * Deletes rows that can never authenticate again.
 * Complements on-demand deletes in requireAuth / reset / verify.
 */
export async function cleanupExpiredAuthData(): Promise<CleanupResult> {
  const now = new Date();

  const expiredSessions = await db
    .delete(sessions)
    .where(lt(sessions.expiresAt, now))
    .returning({ id: sessions.id });

  const expiredPasswordResets = await db
    .delete(passwordResetTokens)
    .where(lt(passwordResetTokens.expiresAt, now))
    .returning({ id: passwordResetTokens.id });

  const expiredEmailVerifications = await db
    .delete(emailVerificationTokens)
    .where(lt(emailVerificationTokens.expiresAt, now))
    .returning({ id: emailVerificationTokens.id });

  return {
    sessions: expiredSessions.length,
    passwordResetTokens: expiredPasswordResets.length,
    emailVerificationTokens: expiredEmailVerifications.length,
  };
}
