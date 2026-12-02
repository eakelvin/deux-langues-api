import { env } from "../config/env.js";

/**
 * Dev stub: logs links. Swap for Resend/SES/etc. in production.
 * Never put the raw token in an API JSON response — only in the email channel.
 */
async function sendDevOrWarn(kind: string, to: string, url: string): Promise<void> {
  if (env.isProduction) {
    console.warn(
      `${kind} email not sent to ${to}: configure a real email provider (URL omitted from logs).`,
    );
    return;
  }

  console.log(`[dev email] To: ${to}`);
  console.log(`[dev email] ${kind} link: ${url}`);
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  await sendDevOrWarn("Password reset", to, resetUrl);
}

export async function sendEmailVerificationEmail(to: string, verifyUrl: string): Promise<void> {
  await sendDevOrWarn("Email verification", to, verifyUrl);
}
