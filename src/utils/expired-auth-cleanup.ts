import { env } from "../config/env.js";
import { cleanupExpiredAuthData } from "../services/cleanup.service.js";

function logCleanup(result: Awaited<ReturnType<typeof cleanupExpiredAuthData>>): void {
  const total =
    result.sessions + result.passwordResetTokens + result.emailVerificationTokens;
  if (total === 0) return;

  console.log(
    `[cleanup] removed expired auth rows: sessions=${result.sessions}, password_reset_tokens=${result.passwordResetTokens}, email_verification_tokens=${result.emailVerificationTokens}`,
  );
}

/** Runs once immediately, then on an interval. Returns the timer handle. */
export function startExpiredAuthCleanup(
  intervalMs = env.sessionCleanupIntervalMs,
): NodeJS.Timeout {
  const run = async () => {
    try {
      const result = await cleanupExpiredAuthData();
      logCleanup(result);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Unknown cleanup error";
      console.error(`[cleanup] failed: ${message}`);
    }
  };

  void run();
  return setInterval(() => {
    void run();
  }, intervalMs);
}
