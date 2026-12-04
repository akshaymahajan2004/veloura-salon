if (typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile();
  } catch {
    // .env optional if env vars already provided
  }
}
import { addDays } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db/prisma";
import {
  BookingError,
  cancelBookingByToken,
  createBookingTransactional,
  getAvailableSlotsForDate,
  rescheduleBookingByToken,
} from "@/lib/booking/service";

describe("Booking Engine PostgreSQL Integration", () => {
  const createdAppointmentIds: string[] = [];
  const testEmail = "integration.guest@veloura.test";

  afterAll(async () => {
    if (createdAppointmentIds.length > 0) {
      await prisma.appointment.deleteMany({
        where: { id: { in: createdAppointmentIds } },
      });
    }
    await prisma.customer.deleteMany({ where: { email: testEmail } });
    await prisma.$disconnect();
  });

  it("prevents concurrent double booking, supports rescheduling and cancellation", async () => {
    const service = await prisma.service.findFirst({
      where: { isActive: true, bookingEnabled: true },
    });
    const stylist = await prisma.stylist.findFirst({
      where: { isActive: true },
    });

    expect(service).toBeTruthy();
    expect(stylist).toBeTruthy();

    // Find an open date in next 10 days (skipping Monday closed day)
    let chosenDateStr = "";
    let slotsResult: Awaited<ReturnType<typeof getAvailableSlotsForDate>> | null = null;

    for (let offset = 2; offset <= 10; offset++) {
      const candidate = formatInTimeZone(addDays(new Date(), offset), "Asia/Kolkata", "yyyy-MM-dd");
      const avail = await getAvailableSlotsForDate({
        serviceId: service!.id,
        stylistId: stylist!.id,
        dateStr: candidate,
      });
      if (avail.slots.length >= 2) {
        chosenDateStr = candidate;
        slotsResult = avail;
        break;
      }
    }

    expect(slotsResult).toBeTruthy();
    const targetSlot = slotsResult!.slots[0];
    const secondSlot = slotsResult!.slots[slotsResult!.slots.length - 1];

    // Concurrent race condition test: two requests for the exact same stylist & slot
    const results = await Promise.allSettled([
      createBookingTransactional({
        serviceId: service!.id,
        stylistId: stylist!.id,
        dateStr: chosenDateStr,
        startIso: targetSlot.startIso,
        fullName: "Integration Guest A",
        email: testEmail,
        phone: "+91 98200 11111",
        preferredContact: "EMAIL",
      }),
      createBookingTransactional({
        serviceId: service!.id,
        stylistId: stylist!.id,
        dateStr: chosenDateStr,
        startIso: targetSlot.startIso,
        fullName: "Integration Guest B",
        email: testEmail,
        phone: "+91 98200 22222",
        preferredContact: "EMAIL",
      }),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);

    const winner = (fulfilled[0] as PromiseFulfilledResult<
      Awaited<ReturnType<typeof createBookingTransactional>>
    >).value;
    createdAppointmentIds.push(winner.appointmentId);

    const err = (rejected[0] as PromiseRejectedResult).reason;
    expect(err).toBeInstanceOf(BookingError);
    expect((err as BookingError).status).toBe(409);

    // Slot must now be hidden in availability query
    const afterBookAvail = await getAvailableSlotsForDate({
      serviceId: service!.id,
      stylistId: stylist!.id,
      dateStr: chosenDateStr,
    });
    expect(afterBookAvail.slots.some((s) => s.startIso === targetSlot.startIso)).toBe(false);

    // Reschedule atomically to secondSlot
    const resched = await rescheduleBookingByToken({
      rawToken: winner.rawManageToken,
      newStartIso: secondSlot.startIso,
    });
    expect(resched.updated.startAt.toISOString()).toBe(new Date(secondSlot.startIso).toISOString());

    // Old targetSlot should now be released and available again
    const afterReschedAvail = await getAvailableSlotsForDate({
      serviceId: service!.id,
      stylistId: stylist!.id,
      dateStr: chosenDateStr,
    });
    expect(afterReschedAvail.slots.some((s) => s.startIso === targetSlot.startIso)).toBe(true);

    // Cancel booking cleanly via token
    const cancelled = await cancelBookingByToken(winner.rawManageToken, "Integration test cleanup");
    expect(cancelled.status).toBe("CANCELLED");
  });
});
