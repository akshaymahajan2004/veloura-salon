import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { createBookingSchema } from "@/lib/validation/schemas";
import { BookingError, createBookingTransactional } from "@/lib/booking/service";
import { sendBookingLifecycleEmails } from "@/lib/email/service";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { createRazorpayOrder, isRazorpayConfigured } from "@/lib/payments/razorpay";
import { prisma } from "@/lib/db/prisma";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`booking:${ip}`, 15, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many booking attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please check your booking details.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const settings = await getPublicBusinessSettings();
    const wantsOnlinePayment =
      parsed.data.paymentChoice === "ONLINE" &&
      settings.onlinePaymentsEnabled &&
      settings.paymentMode !== "PAY_AT_SALON" &&
      isRazorpayConfigured();

    const booking = await createBookingTransactional({
      serviceId: parsed.data.serviceId,
      stylistId: parsed.data.stylistId,
      dateStr: parsed.data.date,
      startIso: parsed.data.startIso,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      preferredContact: parsed.data.preferredContact,
      notes: parsed.data.notes,
      requiresOnlinePayment: wantsOnlinePayment,
    });

    let razorpayOrder: {
      orderId: string;
      amountMinor: number;
      currency: string;
      keyId: string;
    } | null = null;

    if (wantsOnlinePayment && booking.depositRequiredMinor > 0) {
      const order = await createRazorpayOrder({
        amountMinor: booking.depositRequiredMinor,
        currency: booking.currency,
        receipt: booking.bookingRef,
        notes: { appointmentId: booking.appointmentId, bookingRef: booking.bookingRef },
      });

      await prisma.payment.updateMany({
        where: { appointmentId: booking.appointmentId, provider: "RAZORPAY" },
        data: { providerOrderId: order.id },
      });

      razorpayOrder = {
        orderId: order.id,
        amountMinor: order.amount,
        currency: order.currency,
        keyId: process.env.RAZORPAY_KEY_ID || "",
      };
    }

    // Separate email delivery from booking transaction; never fail booking if email errors
    let emailStatus = { customerEmailDelivered: false, salonEmailDelivered: false };
    if (!razorpayOrder) {
      emailStatus = await sendBookingLifecycleEmails({
        appointmentId: booking.appointmentId,
        rawManageToken: booking.rawManageToken,
        event: "CREATED",
      });
    }

    return NextResponse.json(
      {
        bookingRef: booking.bookingRef,
        status: booking.status,
        manageToken: booking.rawManageToken,
        priceMinor: booking.priceMinor,
        depositRequiredMinor: booking.depositRequiredMinor,
        currency: booking.currency,
        stylistName: booking.stylistName,
        serviceName: booking.serviceName,
        razorpayOrder,
        emailDelivered: emailStatus.customerEmailDelivered,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error("[POST /api/bookings]", error);
    return NextResponse.json(
      { error: "Unable to complete reservation right now. Please try again." },
      { status: 500 }
    );
  }
}
