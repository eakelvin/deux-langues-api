import argon2 from "argon2";
import { and, desc, eq, gt, ne } from "drizzle-orm";
import { env } from "../config/env.js";
import { db } from "../db/index.js";
import {
  emailVerificationTokens,
  passwordResetTokens,
  sessions,
  users,
} from "../db/schema.js";
import { sendEmailVerificationEmail, sendPasswordResetEmail } from "./email.service.js";
import { sessionExpiresAt, shouldRenewSession } from "../utils/session-cookie.js";
import { createSessionToken, hashSessionToken } from "../utils/session-token.js";
import { HttpError } from "../utils/http-error.js";

const forgotPasswordMessage =
  "If that email is registered, we sent password reset instructions.";

const resendVerificationMessage =
  "If that email needs verification, we sent a new link.";

type SessionRow = typeof sessions.$inferSelect;

type UserRow = typeof users.$inferSelect;

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type PublicSession = {
  id: string;
  createdAt: Date;
  expiresAt: Date;
  ip: string | null;
  userAgent: string | null;
  current: boolean;
};

function toPublicSession(
  session: typeof sessions.$inferSelect,
  currentSessionId: string,
): PublicSession {
  return {
    id: session.id,
    createdAt: session.createdAt,
    expiresAt: session.expiresAt,
    ip: session.ip,
    userAgent: session.userAgent,
    current: session.id === currentSessionId,
  };
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerifiedAt != null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function issueEmailVerification(user: UserRow): Promise<void> {
  await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.userId, user.id));

  const rawToken = createSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + env.emailVerificationTtlMs);

  await db.insert(emailVerificationTokens).values({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  const verifyUrl = `${env.frontendOrigin}/verify-email?token=${encodeURIComponent(rawToken)}`;
  await sendEmailVerificationEmail(user.email, verifyUrl);
}

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "23505"
  );
}

export const authService = {
  async register(input: { name: string; email: string; password: string }): Promise<PublicUser> {
    const name = input.name.trim();
    const email = normalizeEmail(input.email);

    const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      throw new HttpError(409, "Email is already registered");
    }

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });

    try {
      const [user] = await db
        .insert(users)
        .values({ name, email, passwordHash })
        .returning();
      await issueEmailVerification(user);
      return toPublicUser(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new HttpError(409, "Email is already registered");
      }
      throw error;
    }
  },

  async login(input: {
    email: string;
    password: string;
    ip?: string | null;
    userAgent?: string | null;
  }): Promise<{
    user: PublicUser;
    sessionToken: string;
  }> {
    const email = normalizeEmail(input.email);
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    const invalidCredentials = (): never => {
      throw new HttpError(401, "Invalid email or password");
    };

    if (!user) {
      invalidCredentials();
    }

    const passwordOk = await argon2.verify(user.passwordHash, input.password);
    if (!passwordOk) {
      invalidCredentials();
    }

    const sessionToken = createSessionToken();
    const tokenHash = hashSessionToken(sessionToken);
    const expiresAt = sessionExpiresAt();

    await db.insert(sessions).values({
      userId: user.id,
      tokenHash,
      expiresAt,
      ip: input.ip ?? null,
      userAgent: input.userAgent ?? null,
    });

    return { user: toPublicUser(user), sessionToken };
  },

  /** Deletes the session row for this token so the cookie can no longer authenticate. */
  async logout(sessionToken: string | undefined): Promise<void> {
    if (!sessionToken) return;
    const tokenHash = hashSessionToken(sessionToken);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  },

  /**
   * Sliding renewal + session ID regeneration.
   * When less than half the TTL remains: new random token, new hash, fresh expires_at.
   * The old cookie value stops working immediately.
   */
  async renewSessionIfNeeded(session: SessionRow): Promise<string | null> {
    if (!shouldRenewSession(session.expiresAt)) {
      return null;
    }

    const sessionToken = createSessionToken();
    const tokenHash = hashSessionToken(sessionToken);
    const expiresAt = sessionExpiresAt();

    await db
      .update(sessions)
      .set({ tokenHash, expiresAt })
      .where(eq(sessions.id, session.id));

    return sessionToken;
  },

  /**
   * Always returns the same message (no email enumeration).
   * Creates a single-use hashed token and "sends" a reset link via email.service.
   */
  async forgotPassword(input: { email: string }): Promise<{ message: string }> {
    const email = normalizeEmail(input.email);
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user) {
      return { message: forgotPasswordMessage };
    }

    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, user.id));

    const rawToken = createSessionToken();
    const tokenHash = hashSessionToken(rawToken);
    const expiresAt = new Date(Date.now() + env.passwordResetTtlMs);

    await db.insert(passwordResetTokens).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    const resetUrl = `${env.frontendOrigin}/reset-password?token=${encodeURIComponent(rawToken)}`;
    await sendPasswordResetEmail(user.email, resetUrl);

    return { message: forgotPasswordMessage };
  },

  async resetPassword(input: { token: string; password: string }): Promise<{ message: string }> {
    const tokenHash = hashSessionToken(input.token);
    const [reset] = await db
      .select()
      .from(passwordResetTokens)
      .where(eq(passwordResetTokens.tokenHash, tokenHash))
      .limit(1);

    if (!reset || reset.expiresAt.getTime() <= Date.now()) {
      if (reset) {
        await db.delete(passwordResetTokens).where(eq(passwordResetTokens.id, reset.id));
      }
      throw new HttpError(400, "Invalid or expired reset token");
    }

    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
    });

    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, reset.userId));

    // Single-use: drop all reset tokens for this user
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, reset.userId));
    // Password changed: revoke every active login
    await db.delete(sessions).where(eq(sessions.userId, reset.userId));

    return { message: "Password updated. Please log in." };
  },

  async verifyEmail(input: { token: string }): Promise<{ message: string; user: PublicUser }> {
    const tokenHash = hashSessionToken(input.token);
    const [pending] = await db
      .select()
      .from(emailVerificationTokens)
      .where(eq(emailVerificationTokens.tokenHash, tokenHash))
      .limit(1);

    if (!pending || pending.expiresAt.getTime() <= Date.now()) {
      if (pending) {
        await db.delete(emailVerificationTokens).where(eq(emailVerificationTokens.id, pending.id));
      }
      throw new HttpError(400, "Invalid or expired verification token");
    }

    const [user] = await db
      .update(users)
      .set({ emailVerifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(users.id, pending.userId))
      .returning();

    await db
      .delete(emailVerificationTokens)
      .where(eq(emailVerificationTokens.userId, pending.userId));

    return {
      message: "Email verified.",
      user: toPublicUser(user),
    };
  },

  /** Same message whether missing, already verified, or link sent — no enumeration. */
  async resendVerification(input: { email: string }): Promise<{ message: string }> {
    const email = normalizeEmail(input.email);
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (!user || user.emailVerifiedAt != null) {
      return { message: resendVerificationMessage };
    }

    await issueEmailVerification(user);
    return { message: resendVerificationMessage };
  },

  async listSessions(userId: string, currentSessionId: string): Promise<PublicSession[]> {
    const rows = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, new Date())))
      .orderBy(desc(sessions.createdAt));

    return rows.map((row) => toPublicSession(row, currentSessionId));
  },

  /**
   * Revoke one of the caller's sessions.
   * Returns whether the revoked session was the current one (caller should clear cookie).
   */
  async revokeSession(
    userId: string,
    sessionId: string,
    currentSessionId: string,
  ): Promise<{ revokedCurrent: boolean }> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)))
      .limit(1);

    if (!session) {
      throw new HttpError(404, "Session not found");
    }

    await db.delete(sessions).where(eq(sessions.id, session.id));
    return { revokedCurrent: session.id === currentSessionId };
  },

  async revokeOtherSessions(userId: string, currentSessionId: string): Promise<{ revoked: number }> {
    const deleted = await db
      .delete(sessions)
      .where(and(eq(sessions.userId, userId), ne(sessions.id, currentSessionId)))
      .returning({ id: sessions.id });

    return { revoked: deleted.length };
  },
};
