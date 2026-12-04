import { NextRequest, NextResponse } from "next/server";
import { BookingError, getAvailableSlotsForDate } from "@/lib/booking/service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const serviceId = searchParams.get("serviceId") || "";
    const stylistId = searchParams.get("stylistId") || "any";
    const date = searchParams.get("date") || "";
    const excludeAppointmentId = searchParams.get("excludeAppointmentId") || undefined;

    if (!serviceId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json(
        { error: "serviceId and date (YYYY-MM-DD) are required." },
        { status: 400 }
      );
    }

    const data = await getAvailableSlotsForDate({
      serviceId,
      stylistId,
      dateStr: date,
      excludeAppointmentId,
    });

    return NextResponse.json(data);
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error("[GET /api/availability]", error);
    return NextResponse.json({ error: "Unable to load availability right now." }, { status: 500 });
  }
}
