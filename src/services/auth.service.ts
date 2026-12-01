import argon2 from "argon2";
import { eq } from "drizzle-orm";
import { db } from "../db/index.js";
import { sessions, users } from "../db/schema.js";
import { SESSION_TTL_MS } from "../utils/session-cookie.js";
import { createSessionToken, hashSessionToken } from "../utils/session-token.js";
import { HttpError } from "../utils/http-error.js";

type UserRow = typeof users.$inferSelect;

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  createdAt: Date;
  updatedAt: Date;
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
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
      return toPublicUser(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new HttpError(409, "Email is already registered");
      }
      throw error;
    }
  },

  async login(input: { email: string; password: string }): Promise<{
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
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

    await db.insert(sessions).values({
      userId: user.id,
      tokenHash,
      expiresAt,
    });

    return { user: toPublicUser(user), sessionToken };
  },

  /** Deletes the session row for this token so the cookie can no longer authenticate. */
  async logout(sessionToken: string | undefined): Promise<void> {
    if (!sessionToken) return;
    const tokenHash = hashSessionToken(sessionToken);
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
  },
};
