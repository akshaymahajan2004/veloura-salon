import { NextRequest, NextResponse } from "next/server";
import { rescheduleBookingSchema } from "@/lib/validation/schemas";
import { BookingError, rescheduleBookingByToken } from "@/lib/booking/service";
import { sendBookingLifecycleEmails } from "@/lib/email/service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const body = await request.json().catch(() => ({}));
    const parsed = rescheduleBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reschedule request." }, { status: 400 });
    }

    const { updated, previousStartAt } = await rescheduleBookingByToken({
      rawToken: token,
      newStartIso: parsed.data.startIso,
      newStylistId: parsed.data.stylistId,
    });

    const emailRes = await sendBookingLifecycleEmails({
      appointmentId: updated.id,
      rawManageToken: token,
      event: "RESCHEDULED",
      previousStartAt,
    });

    return NextResponse.json({
      bookingRef: updated.bookingRef,
      startAt: updated.startAt.toISOString(),
      endAt: updated.endAt.toISOString(),
      emailDelivered: emailRes.customerEmailDelivered,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error("[POST /api/bookings/manage/[token]/reschedule]", error);
    return NextResponse.json({ error: "Unable to reschedule booking." }, { status: 500 });
  }
}
