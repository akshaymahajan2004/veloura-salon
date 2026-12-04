import { NextResponse } from "next/server";
import { addHours, isAfter } from "date-fns";
import { getAppointmentByManageToken } from "@/lib/booking/service";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const [appointment, settings] = await Promise.all([
      getAppointmentByManageToken(token),
      getPublicBusinessSettings(),
    ]);

    if (!appointment) {
      return NextResponse.json(
        { error: "This booking management link is invalid or has expired." },
        { status: 404 }
      );
    }

    const now = new Date();
    const canModifyStatus = ["PENDING", "CONFIRMED"].includes(appointment.status);
    const canCancel =
      canModifyStatus &&
      (settings.cancellationWindowHours === 0 ||
        !isAfter(addHours(now, settings.cancellationWindowHours), appointment.startAt));
    const canReschedule =
      canModifyStatus &&
      (settings.rescheduleWindowHours === 0 ||
        !isAfter(addHours(now, settings.rescheduleWindowHours), appointment.startAt));

    return NextResponse.json({
      appointment: {
        id: appointment.id,
        bookingRef: appointment.bookingRef,
        status: appointment.status,
        startAt: appointment.startAt.toISOString(),
        endAt: appointment.endAt.toISOString(),
        priceMinor: appointment.priceMinor,
        depositRequiredMinor: appointment.depositRequiredMinor,
        currency: appointment.currency,
        notes: appointment.notes,
        service: {
          id: appointment.service.id,
          name: appointment.service.name,
          durationMinutes: appointment.service.durationMinutes,
        },
        stylist: {
          id: appointment.stylist.id,
          name: appointment.stylist.name,
          role: appointment.stylist.role,
        },
        customer: {
          fullName: appointment.customer.fullName,
          email: appointment.customer.email,
        },
      },
      policies: {
        canCancel,
        canReschedule,
        cancellationPolicy: settings.cancellationPolicy,
        reschedulingPolicy: settings.reschedulingPolicy,
        timezone: settings.timezone,
        salonName: settings.salonName,
        salonPhone: settings.phone,
        whatsappNumber: settings.whatsappNumber,
        salonAddress: settings.address,
      },
    });
  } catch (error) {
    console.error("[GET /api/bookings/manage/[token]]", error);
    return NextResponse.json({ error: "Unable to load booking details." }, { status: 500 });
  }
}
