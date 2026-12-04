import { describe, expect, it } from "vitest";
import { fromZonedTime } from "date-fns-tz";
import {
  computeAvailableSlotsForStylist,
  mergeStylistSlots,
} from "@/lib/booking/availability";

describe("Availability Engine", () => {
  const tz = "Asia/Kolkata";
  const dateStr = "2026-12-10";
  const now = fromZonedTime("2026-12-09T09:00:00", tz);

  const baseInput = {
    dateStr,
    timezone: tz,
    now,
    serviceDurationMinutes: 60,
    serviceBufferMinutes: 15,
    slotIntervalMinutes: 30,
    minNoticeMinutes: 120,
    maxAdvanceDays: 60,
    salonDay: { isOpen: true, openTime: "10:00", closeTime: "14:00" },
    holiday: null,
    stylistSchedule: { isWorking: true, startTime: "10:00", endTime: "14:00" },
    stylistBreaks: [{ startTime: "12:00", endTime: "12:30" }],
    stylistTimeOffs: [],
    blockingAppointments: [],
  };

  it("computes open slots respecting duration, breaks, and salon close", () => {
    const slots = computeAvailableSlotsForStylist(baseInput);
    const localTimes = slots.map((s) => s.localTime);
    // 10:00 (ends 11:00) -> OK
    // 10:30 (ends 11:30) -> OK
    // 11:00 (ends 12:00) -> OK (just before 12:00 break)
    // 11:30 (ends 12:30) -> overlaps 12:00-12:30 break -> excluded
    // 12:00 -> overlaps break -> excluded
    // 12:30 (ends 13:30) -> OK
    // 13:00 (ends 14:00) -> OK
    // 13:30 (ends 14:30) -> exceeds 14:00 close -> excluded
    expect(localTimes).toEqual(["10:00", "10:30", "11:00", "12:30", "13:00"]);
  });

  it("excludes slots overlapping existing appointments including post-service buffer", () => {
    // Existing appt 10:00-11:00 + 15m buffer = blocked until 11:15
    const slots = computeAvailableSlotsForStylist({
      ...baseInput,
      blockingAppointments: [
        {
          startAt: fromZonedTime("2026-12-10T10:00:00", tz),
          endAt: fromZonedTime("2026-12-10T11:15:00", tz),
        },
      ],
    });
    const localTimes = slots.map((s) => s.localTime);
    expect(localTimes).not.toContain("10:00");
    expect(localTimes).not.toContain("10:30");
    expect(localTimes).not.toContain("11:00");
    expect(localTimes).toContain("12:30");
  });

  it("returns zero slots on closed holidays or closed salon days", () => {
    expect(
      computeAvailableSlotsForStylist({
        ...baseInput,
        holiday: { isClosed: true, openTime: null, closeTime: null },
      })
    ).toEqual([]);

    expect(
      computeAvailableSlotsForStylist({
        ...baseInput,
        salonDay: { isOpen: false, openTime: "10:00", closeTime: "14:00" },
      })
    ).toEqual([]);
  });

  it("enforces minimum notice and maximum advance days", () => {
    const sameDayNow = fromZonedTime("2026-12-10T09:30:00", tz);
    // 120 min notice -> earliest slot >= 11:30
    const slots = computeAvailableSlotsForStylist({
      ...baseInput,
      now: sameDayNow,
    });
    expect(slots.every((s) => s.localTime >= "11:30")).toBe(true);

    // Too far in future
    const tooFar = computeAvailableSlotsForStylist({
      ...baseInput,
      dateStr: "2027-06-01",
    });
    expect(tooFar).toEqual([]);
  });

  it("merges slots across multiple stylists without duplicates", () => {
    const s1 = computeAvailableSlotsForStylist(baseInput);
    const s2 = computeAvailableSlotsForStylist({
      ...baseInput,
      stylistBreaks: [],
    });
    const merged = mergeStylistSlots([
      { stylistId: "st-1", slots: s1 },
      { stylistId: "st-2", slots: s2 },
    ]);
    const elevenThirty = merged.find((m) => m.localTime === "11:30");
    expect(elevenThirty?.stylistIds).toEqual(["st-2"]);
    const ten = merged.find((m) => m.localTime === "10:00");
    expect(ten?.stylistIds).toEqual(["st-1", "st-2"]);
  });
});
