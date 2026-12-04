import { NextRequest, NextResponse } from "next/server";
import { addDays, addMinutes } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { generateSecureToken } from "@/lib/auth/password";
import { sendBookingLifecycleEmails } from "@/lib/email/service";
import { recordAuditLog } from "@/lib/auth/audit";
import { getClientIp } from "@/lib/auth/rate-limit";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { computeAvailableSlotsForStylist } from "@/lib/booking/availability";

const patchBookingSchema = z.object({
  status: z
    .enum(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW", "REJECTED"])
    .optional(),
  internalNotes: z.string().max(1000).optional(),
  cancellationReason: z.string().max(400).optional(),
  startIso: z.string().datetime().optional(),
  stylistId: z.string().min(1).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin();
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = patchBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid update fields." }, { status: 400 });
    }

    const existing = await prisma.appointment.findUnique({
      where: { id },
      include: { service: true },
    });
    if (!existing) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    const settings = await getPublicBusinessSettings();
    let newStartAt = existing.startAt;
    let newEndAt = existing.endAt;
    let newBufferEndAt = existing.bufferEndAt;
    const targetStylistId = parsed.data.stylistId ?? existing.stylistId;

    // Validate reschedule if startIso or stylistId changed
    const isTimeOrStylistChanged =
      Boolean(parsed.data.startIso && parsed.data.startIso !== existing.startAt.toISOString()) ||
      Boolean(parsed.data.stylistId && parsed.data.stylistId !== existing.stylistId);

    if (isTimeOrStylistChanged) {
      newStartAt = parsed.data.startIso ? new Date(parsed.data.startIso) : existing.startAt;
      const bufferMin = existing.service.bufferMinutes ?? settings.defaultBufferMinutes;
      newEndAt = addMinutes(newStartAt, existing.service.durationMinutes);
      newBufferEndAt = addMinutes(newEndAt, bufferMin);

      const dateInZone = formatInTimeZone(newStartAt, settings.timezone, "yyyy-MM-dd");
      const dayOfWeek = Number(formatInTimeZone(newStartAt, settings.timezone, "i")) % 7;

      const [stylist, salonDay, holiday, timeOffs, conflicts] = await Promise.all([
        prisma.stylist.findFirst({
          where: {
            id: targetStylistId,
            isActive: true,
            services: { some: { serviceId: existing.serviceId } },
          },
          include: {
            schedules: { where: { dayOfWeek } },
            breaks: { where: { dayOfWeek } },
          },
        }),
        prisma.salonBusinessHours.findUnique({ where: { dayOfWeek } }),
        prisma.holiday.findUnique({ where: { dateStr: dateInZone } }),
        prisma.stylistTimeOff.findMany({
          where: {
            stylistId: targetStylistId,
            startAt: { lt: newBufferEndAt },
            endAt: { gt: newStartAt },
          },
        }),
        prisma.appointment.findMany({
          where: {
            id: { not: existing.id },
            stylistId: targetStylistId,
            startAt: { lt: newBufferEndAt },
            bufferEndAt: { gt: newStartAt },
            status: { in: ["CONFIRMED", "COMPLETED", "PENDING"] },
          },
        }),
      ]);

      if (!stylist) {
        return NextResponse.json(
          { error: "Selected artist does not perform this service or is inactive." },
          { status: 400 }
        );
      }

      const validSlots = computeAvailableSlotsForStylist({
        dateStr: dateInZone,
        timezone: settings.timezone,
        now: new Date(),
        serviceDurationMinutes: existing.service.durationMinutes,
        serviceBufferMinutes: bufferMin,
        slotIntervalMinutes: settings.slotIntervalMinutes,
        minNoticeMinutes: 0,
        maxAdvanceDays: 365,
        salonDay: salonDay ?? { isOpen: false, openTime: "10:00", closeTime: "20:00" },
        holiday,
        stylistSchedule: stylist.schedules[0] ?? {
          isWorking: false,
          startTime: "10:00",
          endTime: "20:00",
        },
        stylistBreaks: stylist.breaks,
        stylistTimeOffs: timeOffs.map((t) => ({ startAt: t.startAt, endAt: t.endAt })),
        blockingAppointments: conflicts.map((c) => ({ startAt: c.startAt, endAt: c.bufferEndAt })),
      });

      const slotValid = validSlots.some(
        (s) => Math.abs(new Date(s.startIso).getTime() - newStartAt.getTime()) < 1000
      );

      if (!slotValid || conflicts.length > 0) {
        return NextResponse.json(
          { error: "Target time slot conflicts with schedule, break, or another reservation." },
          { status: 409 }
        );
      }
    }

    const updated = await prisma.appointment.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.internalNotes !== undefined
          ? { internalNotes: parsed.data.internalNotes }
          : {}),
        ...(parsed.data.status === "CANCELLED"
          ? {
              cancelledAt: new Date(),
              cancellationReason: parsed.data.cancellationReason || "Cancelled by studio",
            }
          : {}),
        ...(isTimeOrStylistChanged
          ? {
              stylistId: targetStylistId,
              startAt: newStartAt,
              endAt: newEndAt,
              bufferEndAt: newBufferEndAt,
              reminder24hSentAt: null,
              reminder2hSentAt: null,
            }
          : {}),
      },
      include: { customer: true, service: true, stylist: true },
    });

    // Generate a fresh manage token if sending lifecycle notifications
    const shouldNotifyCancel = parsed.data.status === "CANCELLED" && existing.status !== "CANCELLED";
    const shouldNotifyConfirm =
      parsed.data.status === "CONFIRMED" && existing.status === "PENDING";

    if (shouldNotifyCancel || shouldNotifyConfirm || isTimeOrStylistChanged) {
      const { rawToken, tokenHash } = generateSecureToken(24);
      await prisma.bookingToken.create({
        data: {
          appointmentId: updated.id,
          tokenHash,
          expiresAt: addDays(updated.endAt, 30),
        },
      });

      if (shouldNotifyCancel) {
        await sendBookingLifecycleEmails({
          appointmentId: updated.id,
          rawManageToken: rawToken,
          event: "CANCELLED",
        });
      } else if (isTimeOrStylistChanged) {
        await sendBookingLifecycleEmails({
          appointmentId: updated.id,
          rawManageToken: rawToken,
          event: "RESCHEDULED",
          previousStartAt: existing.startAt,
        });
      } else if (shouldNotifyConfirm) {
        await sendBookingLifecycleEmails({
          appointmentId: updated.id,
          rawManageToken: rawToken,
          event: "CONFIRMED_BY_ADMIN",
        });
      }
    }

    await recordAuditLog({
      adminUserId: admin.sub,
      action: "ADMIN_BOOKING_UPDATED",
      entityType: "Appointment",
      entityId: updated.id,
      details: {
        bookingRef: updated.bookingRef,
        previousStatus: existing.status,
        newStatus: updated.status,
        rescheduled: isTimeOrStylistChanged,
      },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ appointment: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[PATCH /api/admin/bookings/[id]]", error);
    return NextResponse.json({ error: "Unable to update appointment." }, { status: 500 });
  }
}
