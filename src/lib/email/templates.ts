import { formatInTimeZone } from "date-fns-tz";
import { formatCurrency, formatDuration } from "@/lib/utils/format";

export interface EmailRenderResult {
  subject: string;
  html: string;
  text: string;
}

export interface BookingEmailContext {
  salonName: string;
  salonAddress: string;
  salonPhone: string;
  salonEmail: string;
  timezone: string;
  currency: string;
  bookingRef: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  serviceName: string;
  stylistName: string;
  startAt: Date;
  endAt: Date;
  durationMinutes: number;
  priceMinor: number;
  depositRequiredMinor?: number;
  notes?: string | null;
  cancellationPolicy: string;
  manageUrl: string;
  calendarUrl?: string;
  adminUrl?: string;
  previousStartAt?: Date;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSalonDate(date: Date, timezone: string): string {
  return formatInTimeZone(date, timezone, "EEEE, MMMM d, yyyy");
}

function formatSalonTime(date: Date, timezone: string): string {
  return formatInTimeZone(date, timezone, "h:mm a zzz");
}

function wrapEmailLayout(params: {
  salonName: string;
  eyebrow: string;
  heading: string;
  bodyHtml: string;
  salonAddress: string;
  salonPhone: string;
  salonEmail: string;
}): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(params.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0A0A0C;color:#F1EDE5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#0A0A0C;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background-color:#141418;border:1px solid rgba(255,255,255,0.12);">
          <tr>
            <td style="padding:32px 32px 24px;border-bottom:1px solid rgba(255,255,255,0.1);">
              <div style="font-size:22px;letter-spacing:0.22em;text-transform:uppercase;color:#F1EDE5;font-weight:500;">
                ${escapeHtml(params.salonName)}
              </div>
              <div style="margin-top:10px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#C6A574;">
                ${escapeHtml(params.eyebrow)}
              </div>
              <h1 style="margin:12px 0 0;font-size:28px;line-height:1.2;font-weight:400;color:#F1EDE5;">
                ${escapeHtml(params.heading)}
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;">
              ${params.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:24px 32px;background-color:#0F0F13;border-top:1px solid rgba(255,255,255,0.1);font-size:12px;line-height:1.6;color:#A5A1A0;">
              <strong style="color:#F1EDE5;">${escapeHtml(params.salonName)}</strong><br/>
              ${escapeHtml(params.salonAddress)}<br/>
              ${escapeHtml(params.salonPhone)} &middot; ${escapeHtml(params.salonEmail)}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function renderDetailTable(rows: [string, string][]): string {
  const rowsHtml = rows
    .map(
      ([label, val]) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.08);font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#A5A1A0;width:40%;vertical-align:top;">
          ${escapeHtml(label)}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.08);font-size:14px;color:#F1EDE5;text-align:right;">
          ${escapeHtml(val)}
        </td>
      </tr>`
    )
    .join("");
  return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;">${rowsHtml}</table>`;
}

export function buildBookingConfirmationEmail(ctx: BookingEmailContext): EmailRenderResult {
  const dateStr = formatSalonDate(ctx.startAt, ctx.timezone);
  const timeStr = formatSalonTime(ctx.startAt, ctx.timezone);
  const priceStr = formatCurrency(ctx.priceMinor, ctx.currency);

  const subject = `Your appointment is confirmed — ${ctx.salonName}`;
  const details: [string, string][] = [
    ["Reference", ctx.bookingRef],
    ["Service", ctx.serviceName],
    ["Stylist", ctx.stylistName],
    ["Date", dateStr],
    ["Time", timeStr],
    ["Duration", formatDuration(ctx.durationMinutes)],
    ["Total", priceStr],
  ];

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#F1EDE5;">
      Dear ${escapeHtml(ctx.customerName)},
    </p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#A5A1A0;">
      Your studio reservation is confirmed. We look forward to welcoming you.
    </p>
    ${renderDetailTable(details)}
    <table role="presentation" cellspacing="0" cellpadding="0" style="margin:24px 0 16px;">
      <tr>
        <td style="padding-right:12px;">
          <a href="${escapeHtml(ctx.manageUrl)}" style="display:inline-block;padding:12px 22px;background-color:#C87940;color:#0A0A0C;text-decoration:none;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;font-weight:600;">
            Manage Appointment
          </a>
        </td>
        ${
          ctx.calendarUrl
            ? `<td>
          <a href="${escapeHtml(ctx.calendarUrl)}" style="display:inline-block;padding:12px 20px;border:1px solid rgba(255,255,255,0.22);color:#F1EDE5;text-decoration:none;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;">
            Add to Calendar
          </a>
        </td>`
            : ""
        }
      </tr>
    </table>
    <p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:#A5A1A0;">
      <strong style="color:#C6A574;">Studio Policy:</strong> ${escapeHtml(ctx.cancellationPolicy)}
    </p>
  `;

  const html = wrapEmailLayout({
    salonName: ctx.salonName,
    eyebrow: "Reservation Confirmed",
    heading: "We look forward to seeing you",
    bodyHtml,
    salonAddress: ctx.salonAddress,
    salonPhone: ctx.salonPhone,
    salonEmail: ctx.salonEmail,
  });

  const text = `${ctx.salonName} — Appointment Confirmed
Reference: ${ctx.bookingRef}
Service: ${ctx.serviceName}
Stylist: ${ctx.stylistName}
Date: ${dateStr}
Time: ${timeStr}
Duration: ${formatDuration(ctx.durationMinutes)}
Price: ${priceStr}

Manage or reschedule: ${ctx.manageUrl}
Policy: ${ctx.cancellationPolicy}
Location: ${ctx.salonAddress} | ${ctx.salonPhone}`;

  return { subject, html, text };
}

export function buildBookingPendingEmail(ctx: BookingEmailContext): EmailRenderResult {
  const dateStr = formatSalonDate(ctx.startAt, ctx.timezone);
  const timeStr = formatSalonTime(ctx.startAt, ctx.timezone);
  const subject = `Booking request received — ${ctx.salonName}`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#F1EDE5;">
      Dear ${escapeHtml(ctx.customerName)},
    </p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#A5A1A0;">
      We have received your appointment request and are holding your requested time while our concierge reviews availability. You will receive a separate confirmation email shortly.
    </p>
    ${renderDetailTable([
      ["Reference", ctx.bookingRef],
      ["Status", "Awaiting Confirmation"],
      ["Service", ctx.serviceName],
      ["Stylist", ctx.stylistName],
      ["Date", dateStr],
      ["Time", timeStr],
      ["Estimated Total", formatCurrency(ctx.priceMinor, ctx.currency)],
    ])}
    <p style="margin:20px 0 0;">
      <a href="${escapeHtml(ctx.manageUrl)}" style="display:inline-block;padding:12px 22px;border:1px solid rgba(255,255,255,0.22);color:#F1EDE5;text-decoration:none;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;">
        View Request Status
      </a>
    </p>
  `;

  return {
    subject,
    html: wrapEmailLayout({
      salonName: ctx.salonName,
      eyebrow: "Request Received",
      heading: "Awaiting Studio Confirmation",
      bodyHtml,
      salonAddress: ctx.salonAddress,
      salonPhone: ctx.salonPhone,
      salonEmail: ctx.salonEmail,
    }),
    text: `Your booking request (${ctx.bookingRef}) at ${ctx.salonName} for ${ctx.serviceName} with ${ctx.stylistName} on ${dateStr} at ${timeStr} is awaiting confirmation. View status: ${ctx.manageUrl}`,
  };
}

export function buildSalonNotificationEmail(ctx: BookingEmailContext): EmailRenderResult {
  const dateStr = formatSalonDate(ctx.startAt, ctx.timezone);
  const timeStr = formatSalonTime(ctx.startAt, ctx.timezone);
  const subject = `New Booking (${ctx.bookingRef}) — ${ctx.customerName}`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:14px;color:#A5A1A0;">
      A new reservation has been created on the platform.
    </p>
    ${renderDetailTable([
      ["Reference", ctx.bookingRef],
      ["Client", ctx.customerName],
      ["Phone", ctx.customerPhone],
      ["Email", ctx.customerEmail],
      ["Service", ctx.serviceName],
      ["Stylist", ctx.stylistName],
      ["Date", dateStr],
      ["Time", timeStr],
      ["Price", formatCurrency(ctx.priceMinor, ctx.currency)],
      ["Notes", ctx.notes?.trim() ? ctx.notes : "None"],
    ])}
    ${
      ctx.adminUrl
        ? `<p style="margin:20px 0 0;">
      <a href="${escapeHtml(ctx.adminUrl)}" style="display:inline-block;padding:12px 22px;background-color:#C87940;color:#0A0A0C;text-decoration:none;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;font-weight:600;">
        Open Admin Dashboard
      </a>
    </p>`
        : ""
    }
  `;

  return {
    subject,
    html: wrapEmailLayout({
      salonName: ctx.salonName,
      eyebrow: "Studio Desk Alert",
      heading: `New Appointment: ${ctx.bookingRef}`,
      bodyHtml,
      salonAddress: ctx.salonAddress,
      salonPhone: ctx.salonPhone,
      salonEmail: ctx.salonEmail,
    }),
    text: `New booking ${ctx.bookingRef}: ${ctx.customerName} (${ctx.customerPhone}, ${ctx.customerEmail}) booked ${ctx.serviceName} with ${ctx.stylistName} on ${dateStr} at ${timeStr}. Notes: ${ctx.notes || "None"}.`,
  };
}

export function buildBookingCancellationEmail(ctx: BookingEmailContext): EmailRenderResult {
  const dateStr = formatSalonDate(ctx.startAt, ctx.timezone);
  const timeStr = formatSalonTime(ctx.startAt, ctx.timezone);
  const subject = `Appointment cancelled (${ctx.bookingRef}) — ${ctx.salonName}`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;color:#F1EDE5;">Dear ${escapeHtml(ctx.customerName)},</p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#A5A1A0;">
      Your appointment has been cancelled as requested, and the time slot has been released.
    </p>
    ${renderDetailTable([
      ["Reference", ctx.bookingRef],
      ["Service", ctx.serviceName],
      ["Stylist", ctx.stylistName],
      ["Original Date", dateStr],
      ["Original Time", timeStr],
      ...(ctx.depositRequiredMinor && ctx.depositRequiredMinor > 0
        ? [
            [
              "Deposit Info",
              `${formatCurrency(ctx.depositRequiredMinor, ctx.currency)} — contact studio desk for refund handling per policy.`,
            ] as [string, string],
          ]
        : []),
    ])}
    <p style="margin:18px 0 0;font-size:13px;color:#A5A1A0;">
      If you wish to rebook at any time, please visit our studio booking page or reach out directly.
    </p>
  `;

  return {
    subject,
    html: wrapEmailLayout({
      salonName: ctx.salonName,
      eyebrow: "Cancellation Confirmed",
      heading: "Your reservation has been cancelled",
      bodyHtml,
      salonAddress: ctx.salonAddress,
      salonPhone: ctx.salonPhone,
      salonEmail: ctx.salonEmail,
    }),
    text: `Appointment ${ctx.bookingRef} (${ctx.serviceName} with ${ctx.stylistName} on ${dateStr} at ${timeStr}) at ${ctx.salonName} has been cancelled.`,
  };
}

export function buildBookingRescheduledEmail(ctx: BookingEmailContext): EmailRenderResult {
  const newDateStr = formatSalonDate(ctx.startAt, ctx.timezone);
  const newTimeStr = formatSalonTime(ctx.startAt, ctx.timezone);
  const prevStr = ctx.previousStartAt
    ? `${formatSalonDate(ctx.previousStartAt, ctx.timezone)} at ${formatSalonTime(ctx.previousStartAt, ctx.timezone)}`
    : "Previous slot";

  const subject = `Appointment rescheduled (${ctx.bookingRef}) — ${ctx.salonName}`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;color:#F1EDE5;">Dear ${escapeHtml(ctx.customerName)},</p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#A5A1A0;">
      Your appointment time has been updated cleanly. Below are your revised details.
    </p>
    ${renderDetailTable([
      ["Reference", ctx.bookingRef],
      ["Previous Time", prevStr],
      ["New Date", newDateStr],
      ["New Time", newTimeStr],
      ["Service", ctx.serviceName],
      ["Stylist", ctx.stylistName],
    ])}
    <p style="margin:22px 0 0;">
      <a href="${escapeHtml(ctx.manageUrl)}" style="display:inline-block;padding:12px 22px;background-color:#C87940;color:#0A0A0C;text-decoration:none;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;font-weight:600;">
        Manage Appointment
      </a>
    </p>
  `;

  return {
    subject,
    html: wrapEmailLayout({
      salonName: ctx.salonName,
      eyebrow: "Reservation Updated",
      heading: "Your appointment has been rescheduled",
      bodyHtml,
      salonAddress: ctx.salonAddress,
      salonPhone: ctx.salonPhone,
      salonEmail: ctx.salonEmail,
    }),
    text: `Your appointment ${ctx.bookingRef} at ${ctx.salonName} has been moved from ${prevStr} to ${newDateStr} at ${newTimeStr} (${ctx.serviceName} with ${ctx.stylistName}). Manage: ${ctx.manageUrl}`,
  };
}

export function buildReminderEmail(
  ctx: BookingEmailContext,
  hoursAhead: 24 | 2
): EmailRenderResult {
  const dateStr = formatSalonDate(ctx.startAt, ctx.timezone);
  const timeStr = formatSalonTime(ctx.startAt, ctx.timezone);
  const subject =
    hoursAhead === 24
      ? `Reminder: Your appointment tomorrow — ${ctx.salonName}`
      : `Reminder: Your appointment in 2 hours — ${ctx.salonName}`;

  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:15px;color:#F1EDE5;">Dear ${escapeHtml(ctx.customerName)},</p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#A5A1A0;">
      This is a gentle reminder of your upcoming visit to ${escapeHtml(ctx.salonName)}.
    </p>
    ${renderDetailTable([
      ["Reference", ctx.bookingRef],
      ["Service", ctx.serviceName],
      ["Stylist", ctx.stylistName],
      ["Date", dateStr],
      ["Time", timeStr],
      ["Address", ctx.salonAddress],
    ])}
    <p style="margin:22px 0 0;">
      <a href="${escapeHtml(ctx.manageUrl)}" style="display:inline-block;padding:12px 22px;border:1px solid rgba(255,255,255,0.22);color:#F1EDE5;text-decoration:none;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;">
        View or Manage Booking
      </a>
    </p>
  `;

  return {
    subject,
    html: wrapEmailLayout({
      salonName: ctx.salonName,
      eyebrow: "Appointment Reminder",
      heading: hoursAhead === 24 ? "Tomorrow at the Studio" : "See you soon",
      bodyHtml,
      salonAddress: ctx.salonAddress,
      salonPhone: ctx.salonPhone,
      salonEmail: ctx.salonEmail,
    }),
    text: `Reminder: ${ctx.serviceName} with ${ctx.stylistName} at ${ctx.salonName} on ${dateStr} at ${timeStr}. Reference: ${ctx.bookingRef}. Manage: ${ctx.manageUrl}`,
  };
}

export function buildContactInquiryEmail(params: {
  salonName: string;
  salonAddress: string;
  salonPhone: string;
  salonEmail: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): EmailRenderResult {
  const bodyHtml = `
    <p style="margin:0 0 16px;font-size:14px;color:#A5A1A0;">
      A new inquiry was submitted via the studio contact form.
    </p>
    ${renderDetailTable([
      ["Name", params.name],
      ["Email", params.email],
      ["Phone", params.phone || "Not provided"],
      ["Subject", params.subject],
    ])}
    <div style="margin-top:16px;padding:16px;background-color:#19191E;border:1px solid rgba(255,255,255,0.1);font-size:14px;line-height:1.6;color:#F1EDE5;white-space:pre-wrap;">${escapeHtml(params.message)}</div>
  `;

  return {
    subject: `Studio Inquiry: ${params.subject} — ${params.name}`,
    html: wrapEmailLayout({
      salonName: params.salonName,
      eyebrow: "Client Inquiry",
      heading: params.subject,
      bodyHtml,
      salonAddress: params.salonAddress,
      salonPhone: params.salonPhone,
      salonEmail: params.salonEmail,
    }),
    text: `Inquiry from ${params.name} (${params.email}, ${params.phone || "No phone"}):\nSubject: ${params.subject}\n\n${params.message}`,
  };
}
