import { randomBytes } from "node:crypto";
import { addDays, addHours, addMinutes, isAfter } from "date-fns";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import type { AppointmentStatus, PreferredContact, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { generateSecureToken, hashToken } from "@/lib/auth/password";
import { getPublicBusinessSettings, getSalonBusinessHours } from "@/lib/db/public-queries";
import {
  computeAvailableSlotsForStylist,
  mergeStylistSlots,
} from "@/lib/booking/availability";
import type { AvailableSlot } from "@/types";

export class BookingError extends Error {
  status: number;
  code: string;
  constructor(message: string, status = 400, code = "BOOKING_ERROR") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function generateBookingRef(): string {
  const year = new Date().getFullYear();
  const suffix = randomBytes(3).toString("hex").toUpperCase();
  return `VLR-${year}-${suffix}`;
}

export async function getAvailableSlotsForDate(params: {
  serviceId: string;
  stylistId: string; // specific ID or "any"
  dateStr: string; // YYYY-MM-DD in salon timezone
  excludeAppointmentId?: string;
}): Promise<{
  timezone: string;
  slots: AvailableSlot[];
  isSalonClosed: boolean;
  closedReason?: string;
}> {
  const settings = await getPublicBusinessSettings();
  const service = await prisma.service.findFirst({
    where: { id: params.serviceId, isActive: true, bookingEnabled: true },
  });

  if (!service) {
    throw new BookingError("Selected service is unavailable.", 404, "SERVICE_NOT_FOUND");
  }

  const dayStartUtc = fromZonedTime(`${params.dateStr}T00:00:00`, settings.timezone);
  const dayEndUtc = addDays(dayStartUtc, 1);
  const dayOfWeek = Number(formatInTimeZone(dayStartUtc, settings.timezone, "i")) % 7;

  const [hours, holiday, stylists] = await Promise.all([
    getSalonBusinessHours(),
    prisma.holiday.findUnique({ where: { dateStr: params.dateStr } }),
    prisma.stylist.findMany({
      where: {
        isActive: true,
        ...(params.stylistId !== "any" ? { id: params.stylistId } : {}),
        services: { some: { serviceId: service.id } },
      },
      include: {
        schedules: { where: { dayOfWeek } },
        breaks: { where: { dayOfWeek } },
        timeOffs: {
          where: { endAt: { gt: dayStartUtc }, startAt: { lt: dayEndUtc } },
        },
      },
      orderBy: { displayOrder: "asc" },
    }),
  ]);

  const salonDay = hours.find((h) => h.dayOfWeek === dayOfWeek) ?? {
    dayOfWeek,
    isOpen: false,
    openTime: "10:00",
    closeTime: "20:00",
  };

  if (holiday?.isClosed) {
    return {
      timezone: settings.timezone,
      slots: [],
      isSalonClosed: true,
      closedReason: holiday.name,
    };
  }

  if (!salonDay.isOpen && !holiday?.openTime) {
    return {
      timezone: settings.timezone,
      slots: [],
      isSalonClosed: true,
      closedReason: "Studio is closed on this day.",
    };
  }

  if (stylists.length === 0) {
    return { timezone: settings.timezone, slots: [], isSalonClosed: false };
  }

  const now = new Date();
  const blockingAppointments = await prisma.appointment.findMany({
    where: {
      stylistId: { in: stylists.map((s) => s.id) },
      startAt: { lt: dayEndUtc },
      bufferEndAt: { gt: dayStartUtc },
      ...(params.excludeAppointmentId ? { id: { not: params.excludeAppointmentId } } : {}),
      OR: [
        { status: { in: ["CONFIRMED", "COMPLETED"] } },
        {
          status: "PENDING",
          OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: now } }],
        },
      ],
    },
    select: { stylistId: true, startAt: true, bufferEndAt: true },
  });

  const bufferMinutes = service.bufferMinutes ?? settings.defaultBufferMinutes;

  const perStylist = stylists.map((st) => {
    const sched = st.schedules[0] ?? {
      isWorking: false,
      startTime: "10:00",
      endTime: "20:00",
    };

    const stBlocks = blockingAppointments
      .filter((a) => a.stylistId === st.id)
      .map((a) => ({ startAt: a.startAt, endAt: a.bufferEndAt }));

    const slots = computeAvailableSlotsForStylist({
      dateStr: params.dateStr,
      timezone: settings.timezone,
      now,
      serviceDurationMinutes: service.durationMinutes,
      serviceBufferMinutes: bufferMinutes,
      slotIntervalMinutes: settings.slotIntervalMinutes,
      minNoticeMinutes: settings.minNoticeMinutes,
      maxAdvanceDays: settings.maxAdvanceDays,
      salonDay,
      holiday: holiday ?? null,
      stylistSchedule: sched,
      stylistBreaks: st.breaks,
      stylistTimeOffs: st.timeOffs.map((t) => ({ startAt: t.startAt, endAt: t.endAt })),
      blockingAppointments: stBlocks,
    });

    return { stylistId: st.id, slots };
  });

  return {
    timezone: settings.timezone,
    slots: mergeStylistSlots(perStylist),
    isSalonClosed: false,
  };
}

export async function createBookingTransactional(input: {
  serviceId: string;
  stylistId: string; // ID or "any"
  dateStr: string;
  startIso: string;
  fullName: string;
  email: string;
  phone: string;
  preferredContact: PreferredContact;
  notes?: string;
  requiresOnlinePayment?: boolean;
  adminOverride?: boolean;
}): Promise<{
  appointmentId: string;
  bookingRef: string;
  status: AppointmentStatus;
  rawManageToken: string;
  priceMinor: number;
  depositRequiredMinor: number;
  currency: string;
  stylistName: string;
  serviceName: string;
}> {
  const settings = await getPublicBusinessSettings();
  const settingsRow = await prisma.businessSetting.findUnique({ where: { id: "default" } });
  const service = await prisma.service.findFirst({
    where: { id: input.serviceId, isActive: true, bookingEnabled: true },
  });

  if (!service) {
    throw new BookingError("Selected service is not available for booking.", 404, "SERVICE_INVALID");
  }

  const slotStart = new Date(input.startIso);
  if (Number.isNaN(slotStart.getTime())) {
    throw new BookingError("Invalid appointment time.", 400, "INVALID_TIME");
  }

  const bufferMinutes = service.bufferMinutes ?? settings.defaultBufferMinutes;
  const slotEnd = addMinutes(slotStart, service.durationMinutes);
  const slotBufferEnd = addMinutes(slotEnd, bufferMinutes);

  const effectivePriceMinor =
    service.discountedPriceMinor !== null && service.discountedPriceMinor < service.priceMinor
      ? service.discountedPriceMinor
      : service.priceMinor;

  let depositRequiredMinor = 0;
  if (input.requiresOnlinePayment && settings.onlinePaymentsEnabled) {
    if (settings.paymentMode === "FULL_PAYMENT") {
      depositRequiredMinor = effectivePriceMinor;
    } else if (settings.paymentMode === "DEPOSIT") {
      depositRequiredMinor = Math.round((effectivePriceMinor * settings.depositPercentage) / 100);
    }
  }

  const initialStatus: AppointmentStatus =
    input.requiresOnlinePayment && depositRequiredMinor > 0
      ? "PENDING"
      : settings.bookingConfirmationMode === "MANUAL_APPROVAL" && !input.adminOverride
        ? "PENDING"
        : "CONFIRMED";

  const holdExpiresAt =
    input.requiresOnlinePayment && depositRequiredMinor > 0
      ? addMinutes(new Date(), settingsRow?.pendingExpirationMinutes ?? 15)
      : null;

  const { rawToken, tokenHash } = generateSecureToken(24);

  const result = await prisma.$transaction(
    async (tx) => {
      const candidates = await tx.stylist.findMany({
        where: {
          isActive: true,
          ...(input.stylistId !== "any" ? { id: input.stylistId } : {}),
          services: { some: { serviceId: service.id } },
        },
        include: {
          schedules: true,
          breaks: true,
        },
        orderBy: { displayOrder: "asc" },
      });

      if (candidates.length === 0) {
        throw new BookingError("No qualified stylist found for this service.", 404, "NO_STYLIST");
      }

      const dateInZone = formatInTimeZone(slotStart, settings.timezone, "yyyy-MM-dd");
      const dayOfWeek = Number(formatInTimeZone(slotStart, settings.timezone, "i")) % 7;
      const [hours, holiday] = await Promise.all([
        tx.salonBusinessHours.findUnique({ where: { dayOfWeek } }),
        tx.holiday.findUnique({ where: { dateStr: dateInZone } }),
      ]);

      const salonDay = hours ?? {
        dayOfWeek,
        isOpen: false,
        openTime: "10:00",
        closeTime: "20:00",
      };

      const now = new Date();
      let chosenStylist: (typeof candidates)[number] | null = null;

      for (const candidate of candidates) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${candidate.id}))`;

        const [timeOffs, blockingAppointments] = await Promise.all([
          tx.stylistTimeOff.findMany({
            where: {
              stylistId: candidate.id,
              startAt: { lt: slotBufferEnd },
              endAt: { gt: slotStart },
            },
          }),
          tx.appointment.findMany({
            where: {
              stylistId: candidate.id,
              startAt: { lt: slotBufferEnd },
              bufferEndAt: { gt: slotStart },
              OR: [
                { status: { in: ["CONFIRMED", "COMPLETED"] } },
                {
                  status: "PENDING",
                  OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: now } }],
                },
              ],
            },
            select: { startAt: true, bufferEndAt: true },
          }),
        ]);

        const sched = candidate.schedules.find((s) => s.dayOfWeek === dayOfWeek) ?? {
          isWorking: false,
          startTime: "10:00",
          endTime: "20:00",
        };
        const dayBreaks = candidate.breaks.filter((b) => b.dayOfWeek === dayOfWeek);

        const validSlots = computeAvailableSlotsForStylist({
          dateStr: dateInZone,
          timezone: settings.timezone,
          now,
          serviceDurationMinutes: service.durationMinutes,
          serviceBufferMinutes: bufferMinutes,
          slotIntervalMinutes: settings.slotIntervalMinutes,
          minNoticeMinutes: input.adminOverride ? 0 : settings.minNoticeMinutes,
          maxAdvanceDays: settings.maxAdvanceDays,
          salonDay,
          holiday,
          stylistSchedule: sched,
          stylistBreaks: dayBreaks,
          stylistTimeOffs: timeOffs.map((t) => ({ startAt: t.startAt, endAt: t.endAt })),
          blockingAppointments: blockingAppointments.map((a) => ({
            startAt: a.startAt,
            endAt: a.bufferEndAt,
          })),
        });

        const matchesExactSlot = validSlots.some(
          (s) => Math.abs(new Date(s.startIso).getTime() - slotStart.getTime()) < 1000
        );

        if (matchesExactSlot && blockingAppointments.length === 0 && timeOffs.length === 0) {
          chosenStylist = candidate;
          break;
        }
      }

      if (!chosenStylist) {
        throw new BookingError(
          "This time slot was just reserved or is no longer available. Please choose another time.",
          409,
          "SLOT_CONFLICT"
        );
      }

      const normalizedEmail = input.email.trim().toLowerCase();
      const customer = await tx.customer.upsert({
        where: { email: normalizedEmail },
        update: {
          fullName: input.fullName.trim(),
          phone: input.phone.trim(),
          preferredContact: input.preferredContact,
        },
        create: {
          fullName: input.fullName.trim(),
          email: normalizedEmail,
          phone: input.phone.trim(),
          preferredContact: input.preferredContact,
        },
      });

      const bookingRef = generateBookingRef();
      const appointment = await tx.appointment.create({
        data: {
          bookingRef,
          customerId: customer.id,
          serviceId: service.id,
          stylistId: chosenStylist.id,
          startAt: slotStart,
          endAt: slotEnd,
          bufferEndAt: slotBufferEnd,
          status: initialStatus,
          priceMinor: effectivePriceMinor,
          depositRequiredMinor,
          currency: settings.currency,
          notes: input.notes?.trim() || null,
          holdExpiresAt,
        },
      });

      await tx.bookingToken.create({
        data: {
          appointmentId: appointment.id,
          tokenHash,
          expiresAt: addDays(slotEnd, 30),
        },
      });

      await tx.payment.create({
        data: {
          appointmentId: appointment.id,
          provider:
            input.requiresOnlinePayment && depositRequiredMinor > 0 ? "RAZORPAY" : "PAY_AT_SALON",
          status: "PENDING",
          amountMinor:
            input.requiresOnlinePayment && depositRequiredMinor > 0
              ? depositRequiredMinor
              : effectivePriceMinor,
          currency: settings.currency,
        },
      });

      return {
        appointmentId: appointment.id,
        bookingRef: appointment.bookingRef,
        status: appointment.status,
        rawManageToken: rawToken,
        priceMinor: appointment.priceMinor,
        depositRequiredMinor: appointment.depositRequiredMinor,
        currency: appointment.currency,
        stylistName: chosenStylist.name,
        serviceName: service.name,
      };
    },
    { isolationLevel: "ReadCommitted" }
  );

  return result;
}

export async function getAppointmentByManageToken(rawToken: string) {
  const tokenHash = hashToken(rawToken);
  const record = await prisma.bookingToken.findUnique({
    where: { tokenHash },
    include: {
      appointment: {
        include: {
          customer: true,
          service: true,
          stylist: true,
          payments: { orderBy: { createdAt: "desc" } },
        },
      },
    },
  });

  if (!record || record.revokedAt || isAfter(new Date(), record.expiresAt)) {
    return null;
  }

  return record.appointment;
}

export async function cancelBookingByToken(rawToken: string, reason?: string) {
  const settings = await getPublicBusinessSettings();
  const appointment = await getAppointmentByManageToken(rawToken);
  if (!appointment) {
    throw new BookingError("Booking management link is invalid or expired.", 404, "TOKEN_INVALID");
  }

  if (appointment.status === "CANCELLED") {
    throw new BookingError("This appointment is already cancelled.", 400, "ALREADY_CANCELLED");
  }

  if (["COMPLETED", "NO_SHOW", "REJECTED"].includes(appointment.status)) {
    throw new BookingError(
      "This appointment can no longer be cancelled online.",
      400,
      "CANNOT_CANCEL"
    );
  }

  const deadline = addHours(new Date(), settings.cancellationWindowHours);
  if (settings.cancellationWindowHours > 0 && isAfter(deadline, appointment.startAt)) {
    throw new BookingError(
      `Online cancellation closes ${settings.cancellationWindowHours} hours prior to the appointment. Please contact the studio directly.`,
      400,
      "CANCELLATION_WINDOW_PASSED"
    );
  }

  const updated = await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      status: "CANCELLED",
      cancelledAt: new Date(),
      cancellationReason: reason?.trim() || "Cancelled by customer",
    },
  });

  return updated;
}

export async function rescheduleBookingByToken(params: {
  rawToken: string;
  newStartIso: string;
  newStylistId?: string;
}) {
  const settings = await getPublicBusinessSettings();
  const existing = await getAppointmentByManageToken(params.rawToken);
  if (!existing) {
    throw new BookingError("Booking management link is invalid or expired.", 404, "TOKEN_INVALID");
  }

  if (!["PENDING", "CONFIRMED"].includes(existing.status)) {
    throw new BookingError("This appointment cannot be rescheduled.", 400, "CANNOT_RESCHEDULE");
  }

  const rescheduleDeadline = addHours(new Date(), settings.rescheduleWindowHours);
  if (settings.rescheduleWindowHours > 0 && isAfter(rescheduleDeadline, existing.startAt)) {
    throw new BookingError(
      `Rescheduling closes ${settings.rescheduleWindowHours} hours prior to the appointment.`,
      400,
      "RESCHEDULE_WINDOW_PASSED"
    );
  }

  const newStart = new Date(params.newStartIso);
  if (Number.isNaN(newStart.getTime())) {
    throw new BookingError("Invalid new appointment time.", 400, "INVALID_TIME");
  }

  const targetStylistId = params.newStylistId || existing.stylistId;
  const bufferMinutes = existing.service.bufferMinutes ?? settings.defaultBufferMinutes;
  const newEnd = addMinutes(newStart, existing.service.durationMinutes);
  const newBufferEnd = addMinutes(newEnd, bufferMinutes);

  const previousStartAt = existing.startAt;

  const updated = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${targetStylistId}))`;

    const dateInZone = formatInTimeZone(newStart, settings.timezone, "yyyy-MM-dd");
    const dayOfWeek = Number(formatInTimeZone(newStart, settings.timezone, "i")) % 7;

    const [stylist, salonDay, holiday, timeOffs, conflicts] = await Promise.all([
      tx.stylist.findFirst({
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
      tx.salonBusinessHours.findUnique({ where: { dayOfWeek } }),
      tx.holiday.findUnique({ where: { dateStr: dateInZone } }),
      tx.stylistTimeOff.findMany({
        where: {
          stylistId: targetStylistId,
          startAt: { lt: newBufferEnd },
          endAt: { gt: newStart },
        },
      }),
      tx.appointment.findMany({
        where: {
          id: { not: existing.id },
          stylistId: targetStylistId,
          startAt: { lt: newBufferEnd },
          bufferEndAt: { gt: newStart },
          OR: [
            { status: { in: ["CONFIRMED", "COMPLETED"] } },
            {
              status: "PENDING",
              OR: [{ holdExpiresAt: null }, { holdExpiresAt: { gt: new Date() } }],
            },
          ],
        },
      }),
    ]);

    if (!stylist) {
      throw new BookingError("Selected stylist is unavailable for this service.", 404, "NO_STYLIST");
    }

    const slots = computeAvailableSlotsForStylist({
      dateStr: dateInZone,
      timezone: settings.timezone,
      now: new Date(),
      serviceDurationMinutes: existing.service.durationMinutes,
      serviceBufferMinutes: bufferMinutes,
      slotIntervalMinutes: settings.slotIntervalMinutes,
      minNoticeMinutes: settings.minNoticeMinutes,
      maxAdvanceDays: settings.maxAdvanceDays,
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

    const isValid = slots.some(
      (s) => Math.abs(new Date(s.startIso).getTime() - newStart.getTime()) < 1000
    );

    if (!isValid || conflicts.length > 0) {
      throw new BookingError(
        "The requested new slot is no longer available. Please choose another time.",
        409,
        "SLOT_CONFLICT"
      );
    }

    return tx.appointment.update({
      where: { id: existing.id },
      data: {
        stylistId: targetStylistId,
        startAt: newStart,
        endAt: newEnd,
        bufferEndAt: newBufferEnd,
        reminder24hSentAt: null,
        reminder2hSentAt: null,
      } as Prisma.AppointmentUncheckedUpdateInput,
    });
  });

  return { updated, previousStartAt };
}
