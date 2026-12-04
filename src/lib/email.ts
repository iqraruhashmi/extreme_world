import nodemailer, { type Transporter } from "nodemailer";

/**
 * Email delivery helper.
 * Delivers contact form messages to the owner inbox and sends transactional booking emails.
 *
 * Delivery order:
 * 1. SMTP (Gmail by default) using `EMAIL` + `MAIL_PASSWORD` (a Google "App password").
 *    Optional overrides: `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `EMAIL_FROM`.
 * 2. Resend, when `RESEND_API_KEY` + `EMAIL_FROM` are set.
 * 3. FormSubmit (contact notifications only).
 */
export const OWNER_CONTACT_EMAIL = process.env.CONTACT_EMAIL || "extremeworld203@gmail.com";
export const FORMSUBMIT_ACTION_URL = `https://formsubmit.co/${OWNER_CONTACT_EMAIL}`;
export const FORMSUBMIT_AJAX_URL = `https://formsubmit.co/ajax/${OWNER_CONTACT_EMAIL}`;

const smtpUser = () => (process.env.SMTP_USER || process.env.EMAIL || "").trim();
// Google shows app passwords as "abcd efgh ijkl mnop"; the spaces are not part of the password.
const smtpPassword = () => (process.env.SMTP_PASSWORD || process.env.MAIL_PASSWORD || "").replace(/\s+/g, "");

export function smtpConfigured() {
  return Boolean(smtpUser() && smtpPassword());
}

function resendConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export function emailConfigured() {
  return smtpConfigured() || resendConfigured();
}

const globalForMail = globalThis as typeof globalThis & { __ewMailTransport?: Transporter };

function smtpTransport(): Transporter {
  if (!globalForMail.__ewMailTransport) {
    const port = Number(process.env.SMTP_PORT) || 465;
    globalForMail.__ewMailTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: { user: smtpUser(), pass: smtpPassword() },
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
  }
  return globalForMail.__ewMailTransport;
}

async function sendViaSmtp(to: string, subject: string, text: string, replyTo?: string): Promise<boolean> {
  try {
    const from = process.env.EMAIL_FROM || `EXTREME WORLD <${smtpUser()}>`;
    await smtpTransport().sendMail({ from, to, subject, text, ...(replyTo ? { replyTo } : {}) });
    return true;
  } catch (error) {
    console.error("[email] SMTP delivery failed:", error instanceof Error ? error.message : error);
    return false;
  }
}

export async function sendEmail(to: string, subject: string, text: string, replyTo?: string): Promise<boolean> {
  if (smtpConfigured() && (await sendViaSmtp(to, subject, text, replyTo))) return true;
  if (!resendConfigured()) return false;
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject,
        text,
      }),
    });
    return response.ok;
  } catch {
    return false;
  }
}

export async function sendContactNotificationEmail(payload: {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  destinations?: string;
  skipFormSubmit?: boolean;
}): Promise<{ delivered: boolean; recipient: string; message?: string }> {
  const recipient = OWNER_CONTACT_EMAIL;
  const emailSubject = `[EXTREME WORLD Contact] ${payload.subject || `New message from ${payload.name}`}`;
  const bodyLines = [
    `New contact message for EXTREME WORLD (${recipient})`,
    `--------------------------------------------------`,
    `Name: ${payload.name}`,
    `Email: ${payload.email}`,
    ...(payload.phone ? [`Phone / WhatsApp: ${payload.phone}`] : []),
    `Subject: ${payload.subject || "General Inquiry"}`,
    ...(payload.destinations ? [`Selected Destinations: ${payload.destinations}`] : []),
    ``,
    `Message:`,
    payload.message,
  ];
  const textBody = bodyLines.join("\n");

  const sentViaResend = await sendEmail(recipient, emailSubject, textBody, payload.email);
  if (sentViaResend) {
    return { delivered: true, recipient };
  }

  if (payload.skipFormSubmit) {
    return { delivered: false, recipient };
  }

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${encodeURIComponent(recipient)}`, {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Origin: process.env.NEXT_PUBLIC_SITE_URL || "https://extremeworld.com",
        Referer: process.env.NEXT_PUBLIC_SITE_URL || "https://extremeworld.com/contact",
      },
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        phone: payload.phone || "Not provided",
        subject: payload.subject || "General Inquiry",
        ...(payload.destinations ? { selected_destinations: payload.destinations } : {}),
        message: payload.message,
        _subject: emailSubject,
        _replyto: payload.email,
        _template: "table",
        _captcha: "false",
      }),
    });
    const json = (await response.json().catch(() => null)) as { success?: boolean | string; message?: string } | null;
    const isSuccess = response.ok && (json?.success === true || json?.success === "true");
    return {
      delivered: isSuccess,
      recipient,
      message: json?.message,
    };
  } catch (err) {
    return {
      delivered: false,
      recipient,
      message: err instanceof Error ? err.message : "FormSubmit connection failed.",
    };
  }
}
