import { Resend } from "resend";
import type { EmailTemplateType, Prisma } from "@prisma/client";
import { addHours } from "date-fns";
import { prisma } from "@/lib/db/prisma";
import { BRAND_DEFAULTS } from "@/lib/config/site";
import { generateSecureToken } from "@/lib/auth/password";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import {
  buildBookingCancellationEmail,
  buildBookingConfirmationEmail,
  buildBookingPendingEmail,
  buildBookingRescheduledEmail,
  buildReminderEmail,
  buildSalonNotificationEmail,
  type BookingEmailContext,
  type EmailRenderResult,
} from "@/lib/email/templates";

function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new Resend(apiKey.trim());
}

function getEmailFrom(salonName: string): string {
  return process.env.EMAIL_FROM?.trim() || `${salonName} <onboarding@resend.dev>`;
}

export async function dispatchAndLogEmail(params: {
  appointmentId?: string;
  recipientEmail: string;
  templateType: EmailTemplateType;
  rendered: EmailRenderResult;
  salonName: string;
  payloadMeta?: Record<string, unknown>;
}): Promise<{ delivered: boolean; notificationId: string; error?: string }> {
  const logRow = await prisma.emailNotification.create({
    data: {
      appointmentId: params.appointmentId ?? null,
      recipientEmail: params.recipientEmail,
      templateType: params.templateType,
      subject: params.rendered.subject,
      status: "PENDING",
      attempts: 1,
      lastAttemptAt: new Date(),
      payloadJson: {
        html: params.rendered.html,
        text: params.rendered.text,
        ...(params.payloadMeta ?? {}),
      } as Prisma.InputJsonValue,
    },
  });

  const resend = getResendClient();
  if (!resend) {
    await prisma.emailNotification.update({
      where: { id: logRow.id },
      data: {
        status: "FAILED",
        errorMessage: "RESEND_API_KEY is not configured; queued for retry once configured.",
      },
    });
    return {
      delivered: false,
      notificationId: logRow.id,
      error: "Email service not configured (RESEND_API_KEY missing).",
    };
  }

  try {
    const response = await resend.emails.send({
      from: getEmailFrom(params.salonName),
      to: params.recipientEmail,
      subject: params.rendered.subject,
      html: params.rendered.html,
      text: params.rendered.text,
    });

    if (response.error) {
      await prisma.emailNotification.update({
        where: { id: logRow.id },
        data: {
          status: "FAILED",
          errorMessage: response.error.message,
        },
      });
      return {
        delivered: false,
        notificationId: logRow.id,
        error: response.error.message,
      };
    }

    await prisma.emailNotification.update({
      where: { id: logRow.id },
      data: {
        status: "SENT",
        providerMessageId: response.data?.id ?? null,
        sentAt: new Date(),
        errorMessage: null,
      },
    });
    return { delivered: true, notificationId: logRow.id };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unknown email delivery failure";
    await prisma.emailNotification.update({
      where: { id: logRow.id },
      data: {
        status: "FAILED",
        errorMessage: msg,
      },
    });
    return { delivered: false, notificationId: logRow.id, error: msg };
  }
}

export async function retryEmailNotification(notificationId: string): Promise<{
  delivered: boolean;
  error?: string;
}> {
  const existing = await prisma.emailNotification.findUnique({ where: { id: notificationId } });
  if (!existing) return { delivered: false, error: "Notification record not found." };

  const resend = getResendClient();
  if (!resend) {
    return { delivered: false, error: "RESEND_API_KEY is not configured." };
  }

  const payload = (existing.payloadJson ?? {}) as { html?: string; text?: string };
  if (!payload.html || !payload.text) {
    return { delivered: false, error: "Email payload body unavailable for retry." };
  }

  const settings = await getPublicBusinessSettings();
  try {
    const response = await resend.emails.send({
      from: getEmailFrom(settings.salonName),
      to: existing.recipientEmail,
      subject: existing.subject,
      html: payload.html,
      text: payload.text,
    });

    if (response.error) {
      await prisma.emailNotification.update({
        where: { id: notificationId },
        data: {
          attempts: { increment: 1 },
          lastAttemptAt: new Date(),
          status: "FAILED",
          errorMessage: response.error.message,
        },
      });
      return { delivered: false, error: response.error.message };
    }

    await prisma.emailNotification.update({
      where: { id: notificationId },
      data: {
        attempts: { increment: 1 },
        lastAttemptAt: new Date(),
        status: "SENT",
        sentAt: new Date(),
        providerMessageId: response.data?.id ?? null,
        errorMessage: null,
      },
    });

    return { delivered: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Retry failed";
    await prisma.emailNotification.update({
      where: { id: notificationId },
      data: {
        attempts: { increment: 1 },
        lastAttemptAt: new Date(),
        status: "FAILED",
        errorMessage: msg,
      },
    });
    return { delivered: false, error: msg };
  }
}

export async function sendBookingLifecycleEmails(params: {
  appointmentId: string;
  rawManageToken: string;
  event: "CREATED" | "CANCELLED" | "RESCHEDULED" | "CONFIRMED_BY_ADMIN";
  previousStartAt?: Date;
}): Promise<{ customerEmailDelivered: boolean; salonEmailDelivered: boolean }> {
  const appointment = await prisma.appointment.findUnique({
    where: { id: params.appointmentId },
    include: { customer: true, service: true, stylist: true },
  });
  if (!appointment) {
    return { customerEmailDelivered: false, salonEmailDelivered: false };
  }

  const settings = await getPublicBusinessSettings();
  const baseUrl = BRAND_DEFAULTS.siteUrl.replace(/\/$/, "");
  const manageUrl = `${baseUrl}/booking/manage/${params.rawManageToken}`;
  const calendarUrl = `${baseUrl}/api/bookings/manage/${params.rawManageToken}/ics`;
  const adminUrl = `${baseUrl}/admin/bookings`;

  const ctx: BookingEmailContext = {
    salonName: settings.salonName,
    salonAddress: settings.address,
    salonPhone: settings.phone,
    salonEmail: settings.email,
    timezone: settings.timezone,
    currency: appointment.currency,
    bookingRef: appointment.bookingRef,
    customerName: appointment.customer.fullName,
    customerEmail: appointment.customer.email,
    customerPhone: appointment.customer.phone,
    serviceName: appointment.service.name,
    stylistName: appointment.stylist.name,
    startAt: appointment.startAt,
    endAt: appointment.endAt,
    durationMinutes: appointment.service.durationMinutes,
    priceMinor: appointment.priceMinor,
    depositRequiredMinor: appointment.depositRequiredMinor,
    notes: appointment.notes,
    cancellationPolicy: settings.cancellationPolicy,
    manageUrl,
    calendarUrl,
    adminUrl,
    previousStartAt: params.previousStartAt,
  };

  let customerTemplateType: EmailTemplateType = "BOOKING_CONFIRMED";
  let customerRendered: EmailRenderResult;

  if (params.event === "CANCELLED") {
    customerTemplateType = "BOOKING_CANCELLED";
    customerRendered = buildBookingCancellationEmail(ctx);
  } else if (params.event === "RESCHEDULED") {
    customerTemplateType = "BOOKING_RESCHEDULED";
    customerRendered = buildBookingRescheduledEmail(ctx);
  } else if (params.event === "CREATED" && appointment.status === "PENDING") {
    customerTemplateType = "BOOKING_PENDING";
    customerRendered = buildBookingPendingEmail(ctx);
  } else {
    customerTemplateType = "BOOKING_CONFIRMED";
    customerRendered = buildBookingConfirmationEmail(ctx);
  }

  const customerResult = await dispatchAndLogEmail({
    appointmentId: appointment.id,
    recipientEmail: appointment.customer.email,
    templateType: customerTemplateType,
    rendered: customerRendered,
    salonName: settings.salonName,
  });

  let salonDelivered = true;
  if (params.event === "CREATED") {
    const salonRecipient = process.env.SALON_NOTIFICATION_EMAIL?.trim() || settings.email;
    const salonRendered = buildSalonNotificationEmail(ctx);
    const salonRes = await dispatchAndLogEmail({
      appointmentId: appointment.id,
      recipientEmail: salonRecipient,
      templateType: "SALON_NOTIFICATION",
      rendered: salonRendered,
      salonName: settings.salonName,
    });
    salonDelivered = salonRes.delivered;
  }

  return {
    customerEmailDelivered: customerResult.delivered,
    salonEmailDelivered: salonDelivered,
  };
}

/**
 * Idempotent reminder sweep for cron endpoint (/api/cron/reminders).
 * Uses `reminder24hSentAt` and `reminder2hSentAt` DB flags so reminders are never duplicated.
 */
export async function processDueAppointmentReminders(): Promise<{
  sent24h: number;
  sent2h: number;
}> {
  const settingsRow = await prisma.businessSetting.findUnique({ where: { id: "default" } });
  const settings = await getPublicBusinessSettings();
  const now = new Date();
  const baseUrl = BRAND_DEFAULTS.siteUrl.replace(/\/$/, "");

  let sent24h = 0;
  let sent2h = 0;

  if (settingsRow?.reminder24hEnabled ?? true) {
    const window24End = addHours(now, 24.5);
    const window24Start = addHours(now, 22);
    const due24 = await prisma.appointment.findMany({
      where: {
        status: "CONFIRMED",
        reminder24hSentAt: null,
        startAt: { gte: window24Start, lte: window24End },
      },
      include: { customer: true, service: true, stylist: true },
    });

    for (const appt of due24) {
      const { rawToken, tokenHash } = generateSecureToken(24);
      await prisma.bookingToken.create({
        data: {
          appointmentId: appt.id,
          tokenHash,
          expiresAt: addHours(appt.startAt, 48),
        },
      });
      const rendered = buildReminderEmail(
        {
          salonName: settings.salonName,
          salonAddress: settings.address,
          salonPhone: settings.phone,
          salonEmail: settings.email,
          timezone: settings.timezone,
          currency: appt.currency,
          bookingRef: appt.bookingRef,
          customerName: appt.customer.fullName,
          customerEmail: appt.customer.email,
          customerPhone: appt.customer.phone,
          serviceName: appt.service.name,
          stylistName: appt.stylist.name,
          startAt: appt.startAt,
          endAt: appt.endAt,
          durationMinutes: appt.service.durationMinutes,
          priceMinor: appt.priceMinor,
          cancellationPolicy: settings.cancellationPolicy,
          manageUrl: `${baseUrl}/booking/manage/${rawToken}`,
        },
        24
      );
      await dispatchAndLogEmail({
        appointmentId: appt.id,
        recipientEmail: appt.customer.email,
        templateType: "REMINDER_24H",
        rendered,
        salonName: settings.salonName,
      });
      await prisma.appointment.update({
        where: { id: appt.id },
        data: { reminder24hSentAt: new Date() },
      });
      sent24h++;
    }
  }

  if (settingsRow?.reminder2hEnabled ?? true) {
    const window2End = addHours(now, 2.25);
    const window2Start = addHours(now, 1.25);
    const due2 = await prisma.appointment.findMany({
      where: {
        status: "CONFIRMED",
        reminder2hSentAt: null,
        startAt: { gte: window2Start, lte: window2End },
      },
      include: { customer: true, service: true, stylist: true },
    });

    for (const appt of due2) {
      const { rawToken, tokenHash } = generateSecureToken(24);
      await prisma.bookingToken.create({
        data: {
          appointmentId: appt.id,
          tokenHash,
          expiresAt: addHours(appt.startAt, 24),
        },
      });
      const rendered = buildReminderEmail(
        {
          salonName: settings.salonName,
          salonAddress: settings.address,
          salonPhone: settings.phone,
          salonEmail: settings.email,
          timezone: settings.timezone,
          currency: appt.currency,
          bookingRef: appt.bookingRef,
          customerName: appt.customer.fullName,
          customerEmail: appt.customer.email,
          customerPhone: appt.customer.phone,
          serviceName: appt.service.name,
          stylistName: appt.stylist.name,
          startAt: appt.startAt,
          endAt: appt.endAt,
          durationMinutes: appt.service.durationMinutes,
          priceMinor: appt.priceMinor,
          cancellationPolicy: settings.cancellationPolicy,
          manageUrl: `${baseUrl}/booking/manage/${rawToken}`,
        },
        2
      );
      await dispatchAndLogEmail({
        appointmentId: appt.id,
        recipientEmail: appt.customer.email,
        templateType: "REMINDER_2H",
        rendered,
        salonName: settings.salonName,
      });
      await prisma.appointment.update({
        where: { id: appt.id },
        data: { reminder2hSentAt: new Date() },
      });
      sent2h++;
    }
  }

  return { sent24h, sent2h };
}
