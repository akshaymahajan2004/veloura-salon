import { NextResponse } from "next/server";
import { getAppointmentByManageToken } from "@/lib/booking/service";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { generateAppointmentIcs } from "@/lib/booking/ics";

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const [appointment, settings] = await Promise.all([
    getAppointmentByManageToken(token),
    getPublicBusinessSettings(),
  ]);

  if (!appointment) {
    return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  }

  const ics = generateAppointmentIcs({
    bookingRef: appointment.bookingRef,
    salonName: settings.salonName,
    serviceName: appointment.service.name,
    stylistName: appointment.stylist.name,
    address: settings.address,
    startAt: appointment.startAt,
    endAt: appointment.endAt,
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${appointment.bookingRef}.ics"`,
    },
  });
}
