import { Resend } from "resend";
import { env } from "../config/env.js";
import { HttpError } from "../utils/http-error.js";

let resendClient: Resend | null = null;

function getResendClient(): Resend | null {
  if (!env.resendApiKey) return null;
  if (!resendClient) {
    resendClient = new Resend(env.resendApiKey);
  }
  return resendClient;
}

/**
 * Low-level send. Never put raw auth tokens in API JSON — only in this channel.
 * Without RESEND_API_KEY in development, logs to the console instead.
 */
async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<void> {
  const client = getResendClient();

  if (!client) {
    if (env.isProduction) {
      throw new HttpError(503, "Email service is not configured");
    }
    console.log(`[dev email] To: ${input.to}`);
    console.log(`[dev email] Subject: ${input.subject}`);
    console.log(`[dev email] ${input.text}`);
    return;
  }

  const { error } = await client.emails.send({
    from: env.emailFrom,
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
  });

  if (error) {
    console.error(`Resend error: ${error.message}`);
    throw new HttpError(502, "Failed to send email");
  }
}

export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  await sendEmail({
    to,
    subject: "Reset your Deux Langues password",
    text: `Reset your password using this link (expires soon):\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    html: `
      <p>Reset your password using the link below. It expires soon.</p>
      <p><a href="${resetUrl}">Reset password</a></p>
      <p>If you did not request this, you can ignore this email.</p>
    `.trim(),
  });
}

export async function sendEmailVerificationEmail(to: string, verifyUrl: string): Promise<void> {
  await sendEmail({
    to,
    subject: "Verify your Deux Langues email",
    text: `Verify your email using this link (expires soon):\n\n${verifyUrl}\n\nIf you did not create an account, you can ignore this email.`,
    html: `
      <p>Verify your email using the link below. It expires soon.</p>
      <p><a href="${verifyUrl}">Verify email</a></p>
      <p>If you did not create an account, you can ignore this email.</p>
    `.trim(),
  });
}
