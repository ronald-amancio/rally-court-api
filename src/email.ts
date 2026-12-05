import { config } from "./config.js";
import nodemailer from "nodemailer";

type EmailMessage = {
  email: string;
  name: string;
  subject: string;
  htmlContent: string;
};
const smtpConfigured = Boolean(
  config.BREVO_SMTP_USER && config.BREVO_SMTP_PASSWORD,
);
const transporter = smtpConfigured
  ? nodemailer.createTransport({
      host: config.BREVO_SMTP_HOST,
      port: config.BREVO_SMTP_PORT,
      secure: config.BREVO_SMTP_PORT === 465,
      auth: { user: config.BREVO_SMTP_USER, pass: config.BREVO_SMTP_PASSWORD },
    })
  : null;

async function sendEmail(message: EmailMessage) {
  if (transporter) {
    await transporter.sendMail({
      from: { address: config.EMAIL_FROM, name: config.EMAIL_FROM_NAME },
      to: { address: message.email, name: message.name },
      subject: message.subject,
      html: message.htmlContent,
    });
    return true;
  }
  if (!config.BREVO_API_KEY) return false;
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": config.BREVO_API_KEY,
      "content-type": "application/json",
      accept: "application/json",
    },
    body: JSON.stringify({
      sender: { email: config.EMAIL_FROM, name: config.EMAIL_FROM_NAME },
      to: [{ email: message.email, name: message.name }],
      subject: message.subject,
      htmlContent: message.htmlContent,
    }),
  });
  if (!response.ok)
    throw new Error(`Brevo rejected email (${response.status}).`);
  return true;
}

/** Sends security email through Brevo's HTTPS API so credentials remain API-side. */
export async function sendVerificationCode(
  email: string,
  name: string,
  code: string,
) {
  return sendEmail({
    email,
    name,
    subject: "Verify your Rally Court account",
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:24px"><h1 style="color:#0d7465">Rally Court</h1><p>Hello ${escapeHtml(name)},</p><p>Your verification code is:</p><p style="font-size:30px;font-weight:700;letter-spacing:8px">${code}</p><p>This code expires in 15 minutes. Never share it with anyone.</p></div>`,
  });
}

export async function sendUserInvitation(
  email: string,
  name: string,
  role: string,
  invitationUrl: string,
  inviterName: string,
) {
  return sendEmail({
    email,
    name,
    subject: `You're invited to Rally Court as ${role}`,
    htmlContent: `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;padding:28px;background:#f4f8fc"><div style="background:white;border-radius:18px;padding:30px;border:1px solid #dce6f1"><h1 style="margin:0;color:#0d7465">Rally Court</h1><p style="color:#61708a">Court reservations, sales, and inventory</p><h2>Hello ${escapeHtml(name)},</h2><p>${escapeHtml(inviterName)} invited you to join Rally Court with the <strong>${escapeHtml(role)}</strong> role.</p><p>Use the secure button below to create your password. We will then email a six-digit verification code before your first sign-in.</p><p style="margin:28px 0"><a href="${escapeHtml(invitationUrl)}" style="display:inline-block;padding:13px 22px;border-radius:10px;background:#0d9488;color:white;text-decoration:none;font-weight:bold">Accept invitation</a></p><p style="font-size:12px;color:#718096;overflow-wrap:anywhere">Or copy this link: ${escapeHtml(invitationUrl)}</p><p style="font-size:12px;color:#718096">This invitation expires in 72 hours. If you were not expecting it, you can ignore this email.</p></div></div>`,
  });
}

export type ReservationEmail = {
  reference: string;
  customerName: string;
  customerEmail: string;
  courtName: string;
  startsAt: Date;
  endsAt: Date;
  totalMinor: number;
  depositMinor?: number;
  paymentMethod?: string;
  timezone?: string;
};

const money = (minor: number) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(
    minor / 100,
  );
const reservationTemplate = (
  details: ReservationEmail,
  heading: string,
  introduction: string,
  notice = "",
) => {
  const schedule = `${details.startsAt.toLocaleString("en-PH", { timeZone: details.timezone ?? "Asia/Manila" })} - ${details.endsAt.toLocaleString("en-PH", { timeZone: details.timezone ?? "Asia/Manila" })}`;
  return `<div style="font-family:Arial,sans-serif;max-width:620px;margin:auto;padding:28px;background:#f4f8fc"><div style="background:white;border-radius:18px;padding:30px;border:1px solid #dce6f1"><h1 style="color:#0d7465;margin-top:0">Rally Court</h1><h2>${escapeHtml(heading)}</h2><p>Hello ${escapeHtml(details.customerName)},</p><p>${escapeHtml(introduction)}</p><table style="width:100%;border-collapse:collapse"><tr><td style="padding:7px">Reference</td><td><b>${escapeHtml(details.reference)}</b></td></tr><tr><td style="padding:7px">Court</td><td>${escapeHtml(details.courtName)}</td></tr><tr><td style="padding:7px">Schedule</td><td>${escapeHtml(schedule)}</td></tr><tr><td style="padding:7px">Total</td><td>${money(details.totalMinor)}</td></tr></table>${notice}<p style="font-size:12px;color:#718096">This message was generated by Rally Court. Please retain it for your records.</p></div></div>`;
};

const sendReservationEvent = async (
  details: ReservationEmail,
  subject: string,
  heading: string,
  introduction: string,
  notice = "",
  notifyAdmin = true,
) => {
  if (!config.BREVO_API_KEY && !smtpConfigured) return false;
  const htmlContent = reservationTemplate(
    details,
    heading,
    introduction,
    notice,
  );
  const messages = [
    sendEmail({
      email: details.customerEmail,
      name: details.customerName,
      subject,
      htmlContent,
    }),
  ];
  if (notifyAdmin)
    messages.push(
      sendEmail({
        email: config.ADMIN_NOTIFICATION_EMAIL,
        name: "Rally Court Administrator",
        subject: `${subject} - ${details.reference}`,
        htmlContent,
      }),
    );
  await Promise.all(messages);
  return true;
};

/** Sends the customer proof of reservation and a separate operational alert to the administrator. */
export async function sendReservationConfirmation(details: ReservationEmail) {
  const notice = `<p><strong>Required deposit:</strong> ${money(details.depositMinor ?? 0)}<br/><strong>Payment:</strong> ${escapeHtml(details.paymentMethod ?? "Pending")}</p>`;
  return sendReservationEvent(
    details,
    `Reservation created: ${details.reference}`,
    "Reservation created",
    "Your court reservation has been recorded.",
    notice,
  );
}

export const sendReservationUpdated = (details: ReservationEmail) =>
  sendReservationEvent(
    details,
    `Reservation updated: ${details.reference}`,
    "Reservation updated",
    "Your reservation schedule has been modified. Please review the details below.",
  );
export const sendReservationCancelled = (
  details: ReservationEmail,
  deductionMinor: number,
  creditMinor: number,
  percent: number,
) =>
  sendReservationEvent(
    details,
    `Reservation cancelled: ${details.reference}`,
    "Reservation cancelled",
    "Your reservation has been cancelled.",
    `<p><strong>Cancellation deduction (${percent}%):</strong> ${money(deductionMinor)}<br/><strong>Account credit:</strong> ${money(creditMinor)}</p>`,
  );
export const sendReservationReminder = (
  details: ReservationEmail,
  kind: "DAY_BEFORE" | "TWO_HOURS",
) =>
  sendReservationEvent(
    details,
    `Upcoming reservation reminder: ${details.reference}`,
    "Upcoming reservation",
    kind === "DAY_BEFORE"
      ? "Your reservation is tomorrow."
      : "Your reservation begins in approximately two hours.",
    "",
    false,
  );

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[character]!,
  );
