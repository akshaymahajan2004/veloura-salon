import { NextRequest, NextResponse } from "next/server";
import { cancelBookingSchema } from "@/lib/validation/schemas";
import { BookingError, cancelBookingByToken } from "@/lib/booking/service";
import { sendBookingLifecycleEmails } from "@/lib/email/service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = cancelBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid cancellation details." }, { status: 400 });
    }

    const updated = await cancelBookingByToken(token, parsed.data.reason);

    const emailRes = await sendBookingLifecycleEmails({
      appointmentId: updated.id,
      rawManageToken: token,
      event: "CANCELLED",
    });

    return NextResponse.json({
      status: updated.status,
      bookingRef: updated.bookingRef,
      emailDelivered: emailRes.customerEmailDelivered,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error("[POST /api/bookings/manage/[token]/cancel]", error);
    return NextResponse.json({ error: "Unable to cancel booking." }, { status: 500 });
  }
}
