import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { verifyRazorpayPaymentSignature } from "@/lib/payments/razorpay";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { sendBookingLifecycleEmails } from "@/lib/email/service";

const verifySchema = z.object({
  bookingRef: z.string().min(1),
  manageToken: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payment verification payload." }, { status: 400 });
  }

  const validSignature = verifyRazorpayPaymentSignature({
    orderId: parsed.data.razorpayOrderId,
    paymentId: parsed.data.razorpayPaymentId,
    signature: parsed.data.razorpaySignature,
  });

  if (!validSignature) {
    return NextResponse.json({ error: "Payment signature verification failed." }, { status: 400 });
  }

  const payment = await prisma.payment.findUnique({
    where: { providerOrderId: parsed.data.razorpayOrderId },
    include: { appointment: true },
  });

  if (!payment || payment.appointment.bookingRef !== parsed.data.bookingRef) {
    return NextResponse.json({ error: "Matching booking payment order not found." }, { status: 404 });
  }

  if (payment.status === "PAID") {
    return NextResponse.json({ verified: true, status: payment.appointment.status });
  }

  const settings = await getPublicBusinessSettings();
  const nextStatus =
    settings.bookingConfirmationMode === "MANUAL_APPROVAL" ? "PENDING" : "CONFIRMED";

  await prisma.$transaction([
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "PAID",
        providerPaymentId: parsed.data.razorpayPaymentId,
        providerSignature: parsed.data.razorpaySignature,
      },
    }),
    prisma.appointment.update({
      where: { id: payment.appointmentId },
      data: {
        status: nextStatus,
        holdExpiresAt: null,
      },
    }),
  ]);

  await sendBookingLifecycleEmails({
    appointmentId: payment.appointmentId,
    rawManageToken: parsed.data.manageToken,
    event: "CREATED",
  });

  return NextResponse.json({ verified: true, status: nextStatus });
}
