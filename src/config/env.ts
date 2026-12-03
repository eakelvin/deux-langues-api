import "dotenv/config";
import { z } from "zod";

function isIanaTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-CA", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  NODE_ENV: z.string().default("development"),
  TIME_ZONE: z.string().default("Europe/Paris").refine(isIanaTimeZone, "TIME_ZONE must be an IANA name"),
  /** Absolute session lifetime from login (cookie maxAge + sessions.expires_at). */
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(7),
  /** Primary frontend origin (email links). */
  FRONTEND_ORIGIN: z.string().url().default("http://localhost:3000"),
  /**
   * Comma-separated browser origins allowed for CORS + CSRF.
   * Example: http://localhost:3000,https://deux-langues.vercel.app
   */
  ALLOWED_ORIGINS: z
    .string()
    .default("http://localhost:3000,https://deux-langues.vercel.app"),
  /** How long a password-reset token stays valid. */
  PASSWORD_RESET_TTL_MINUTES: z.coerce.number().int().min(5).max(1440).default(60),
  /** How long an email-verification token stays valid. */
  EMAIL_VERIFICATION_TTL_MINUTES: z.coerce.number().int().min(5).max(10080).default(1440),
  /** How often to sweep expired sessions / auth tokens (milliseconds). */
  SESSION_CLEANUP_INTERVAL_MS: z.coerce
    .number()
    .int()
    .min(60_000)
    .max(24 * 60 * 60_000)
    .default(60 * 60_000),
  DATABASE_URL: z
    .string()
    .refine(
      (value) => value.startsWith("postgresql://") || value.startsWith("postgres://"),
      "DATABASE_URL must be a PostgreSQL connection string",
    ),
  OPENAI_API_KEY: z.string().min(1).optional(),
  /** Resend API key — optional in development (emails log to console). */
  RESEND_API_KEY: z.string().min(1).optional(),
  /** Verified sender, e.g. "Deux Langues <noreply@yourdomain.com>". */
  EMAIL_FROM: z.string().min(1).default("Deux Langues <onboarding@resend.dev>"),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables\n${details}`);
}

function normalizeOrigin(value: string): string {
  return value.trim().replace(/\/$/, "");
}

const frontendOrigin = normalizeOrigin(parsed.data.FRONTEND_ORIGIN);
const allowedOrigins = new Set(
  [
    frontendOrigin,
    ...parsed.data.ALLOWED_ORIGINS.split(",").map(normalizeOrigin),
  ].filter(Boolean),
);

export const env = {
  port: parsed.data.PORT,
  nodeEnv: parsed.data.NODE_ENV,
  isProduction: parsed.data.NODE_ENV === "production",
  sessionTtlMs: parsed.data.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
  frontendOrigin,
  allowedOrigins,
  passwordResetTtlMs: parsed.data.PASSWORD_RESET_TTL_MINUTES * 60 * 1000,
  emailVerificationTtlMs: parsed.data.EMAIL_VERIFICATION_TTL_MINUTES * 60 * 1000,
  sessionCleanupIntervalMs: parsed.data.SESSION_CLEANUP_INTERVAL_MS,
  databaseUrl: parsed.data.DATABASE_URL,
  openAiKey: parsed.data.OPENAI_API_KEY,
  resendApiKey: parsed.data.RESEND_API_KEY,
  emailFrom: parsed.data.EMAIL_FROM,
  timeZone: parsed.data.TIME_ZONE,
};
