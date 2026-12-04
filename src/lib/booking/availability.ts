import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";
import { addMinutes, differenceInCalendarDays } from "date-fns";
import type { AvailableSlot } from "@/types";

export interface ScheduleWindowInput {
  isWorking: boolean;
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
}

export interface BreakWindowInput {
  startTime: string;
  endTime: string;
}

export interface TimeRangeUtc {
  startAt: Date;
  endAt: Date;
}

export interface ComputeStylistSlotsInput {
  dateStr: string; // "YYYY-MM-DD" in salon timezone
  timezone: string;
  now: Date;
  serviceDurationMinutes: number;
  serviceBufferMinutes: number;
  slotIntervalMinutes: number;
  minNoticeMinutes: number;
  maxAdvanceDays: number;
  salonDay: {
    isOpen: boolean;
    openTime: string;
    closeTime: string;
  };
  holiday?: {
    isClosed: boolean;
    openTime: string | null;
    closeTime: string | null;
  } | null;
  stylistSchedule: ScheduleWindowInput;
  stylistBreaks: BreakWindowInput[];
  stylistTimeOffs: TimeRangeUtc[];
  blockingAppointments: TimeRangeUtc[];
}

export function parseTimeToMinutes(hhmm: string): number {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return 0;
  }
  return h * 60 + m;
}

export function minutesToHHmm(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function zonedDateTimeFromDateAndMinutes(
  dateStr: string,
  totalMinutes: number,
  timezone: string
): Date {
  const hhmm = minutesToHHmm(totalMinutes);
  return fromZonedTime(`${dateStr}T${hhmm}:00`, timezone);
}

export function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart.getTime() < bEnd.getTime() && aEnd.getTime() > bStart.getTime();
}

/**
 * Pure server-side slot calculation for one stylist on one salon-local calendar date.
 * All intervals compare in exact UTC instants constructed from the salon's configured timezone.
 */
export function computeAvailableSlotsForStylist(input: ComputeStylistSlotsInput): {
  startIso: string;
  endIso: string;
  localTime: string;
  displayLabel: string;
}[] {
  const {
    dateStr,
    timezone,
    now,
    serviceDurationMinutes,
    serviceBufferMinutes,
    slotIntervalMinutes,
    minNoticeMinutes,
    maxAdvanceDays,
    salonDay,
    holiday,
    stylistSchedule,
    stylistBreaks,
    stylistTimeOffs,
    blockingAppointments,
  } = input;

  // Validate calendar distance from today in salon timezone
  const todayInZoneStr = formatInTimeZone(now, timezone, "yyyy-MM-dd");
  const todayDate = toZonedTime(fromZonedTime(`${todayInZoneStr}T00:00:00`, timezone), timezone);
  const targetDate = toZonedTime(fromZonedTime(`${dateStr}T00:00:00`, timezone), timezone);
  const daysAhead = differenceInCalendarDays(targetDate, todayDate);

  if (daysAhead < 0 || daysAhead > maxAdvanceDays) {
    return [];
  }

  // Determine effective salon window after holiday rules
  let effectiveSalonOpen = salonDay.isOpen;
  let salonOpenTime = salonDay.openTime;
  let salonCloseTime = salonDay.closeTime;

  if (holiday) {
    if (holiday.isClosed) {
      return [];
    }
    if (holiday.openTime && holiday.closeTime) {
      effectiveSalonOpen = true;
      salonOpenTime = holiday.openTime;
      salonCloseTime = holiday.closeTime;
    }
  }

  if (!effectiveSalonOpen || !stylistSchedule.isWorking) {
    return [];
  }

  const windowStartMin = Math.max(
    parseTimeToMinutes(salonOpenTime),
    parseTimeToMinutes(stylistSchedule.startTime)
  );
  const windowEndMin = Math.min(
    parseTimeToMinutes(salonCloseTime),
    parseTimeToMinutes(stylistSchedule.endTime)
  );

  if (windowEndMin - windowStartMin < serviceDurationMinutes) {
    return [];
  }

  const earliestAllowedInstant = addMinutes(now, minNoticeMinutes);
  const breakRanges: TimeRangeUtc[] = stylistBreaks.map((brk) => ({
    startAt: zonedDateTimeFromDateAndMinutes(dateStr, parseTimeToMinutes(brk.startTime), timezone),
    endAt: zonedDateTimeFromDateAndMinutes(dateStr, parseTimeToMinutes(brk.endTime), timezone),
  }));

  const results: {
    startIso: string;
    endIso: string;
    localTime: string;
    displayLabel: string;
  }[] = [];

  for (
    let cursorMin = windowStartMin;
    cursorMin + serviceDurationMinutes <= windowEndMin;
    cursorMin += slotIntervalMinutes
  ) {
    const slotStart = zonedDateTimeFromDateAndMinutes(dateStr, cursorMin, timezone);
    const slotEnd = addMinutes(slotStart, serviceDurationMinutes);
    const slotBufferEnd = addMinutes(slotEnd, serviceBufferMinutes);

    // Must meet minimum booking notice
    if (slotStart.getTime() < earliestAllowedInstant.getTime()) {
      continue;
    }

    // Break check: service itself cannot overlap a stylist break
    const hitsBreak = breakRanges.some((b) => rangesOverlap(slotStart, slotEnd, b.startAt, b.endAt));
    if (hitsBreak) continue;

    // Time off check: service + buffer cannot overlap approved time off
    const hitsTimeOff = stylistTimeOffs.some((t) =>
      rangesOverlap(slotStart, slotBufferEnd, t.startAt, t.endAt)
    );
    if (hitsTimeOff) continue;

    // Existing appointment check: [slotStart, slotBufferEnd) cannot overlap [appt.startAt, appt.bufferEndAt)
    const hitsAppointment = blockingAppointments.some((appt) =>
      rangesOverlap(slotStart, slotBufferEnd, appt.startAt, appt.endAt)
    );
    if (hitsAppointment) continue;

    results.push({
      startIso: slotStart.toISOString(),
      endIso: slotEnd.toISOString(),
      localTime: minutesToHHmm(cursorMin),
      displayLabel: formatInTimeZone(slotStart, timezone, "h:mm a"),
    });
  }

  return results;
}

/**
 * Merges slots across multiple stylists when customer chooses "Any Available Stylist".
 */
export function mergeStylistSlots(
  perStylist: { stylistId: string; slots: ReturnType<typeof computeAvailableSlotsForStylist> }[]
): AvailableSlot[] {
  const byStartIso = new Map<string, AvailableSlot>();

  for (const entry of perStylist) {
    for (const slot of entry.slots) {
      const existing = byStartIso.get(slot.startIso);
      if (existing) {
        if (!existing.stylistIds.includes(entry.stylistId)) {
          existing.stylistIds.push(entry.stylistId);
        }
      } else {
        byStartIso.set(slot.startIso, {
          ...slot,
          stylistIds: [entry.stylistId],
        });
      }
    }
  }

  return Array.from(byStartIso.values()).sort((a, b) => a.startIso.localeCompare(b.startIso));
}

