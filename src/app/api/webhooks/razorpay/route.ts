import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { verifyRazorpayWebhookSignature } from "@/lib/payments/razorpay";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";

export async function POST(request: NextRequest) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") || "";
  const eventId = request.headers.get("x-razorpay-event-id") || "";

  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let payload: {
    event?: string;
    payload?: {
      payment?: {
        entity?: {
          id?: string;
          order_id?: string;
        };
      };
    };
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Malformed JSON." }, { status: 400 });
  }

  // Idempotency guard against duplicate webhook deliveries
  if (eventId) {
    const alreadyProcessed = await prisma.payment.findUnique({
      where: { webhookEventId: eventId },
    });
    if (alreadyProcessed) {
      return NextResponse.json({ ok: true, deduplicated: true });
    }
  }

  const orderId = payload.payload?.payment?.entity?.order_id;
  const paymentId = payload.payload?.payment?.entity?.id;

  if (!orderId) {
    return NextResponse.json({ ok: true });
  }

  const payment = await prisma.payment.findUnique({ where: { providerOrderId: orderId } });
  if (!payment) {
    return NextResponse.json({ ok: true });
  }

  if (payload.event === "payment.captured" || payload.event === "order.paid") {
    const settings = await getPublicBusinessSettings();
    const targetStatus =
      settings.bookingConfirmationMode === "MANUAL_APPROVAL" ? "PENDING" : "CONFIRMED";

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: "PAID",
          providerPaymentId: paymentId ?? payment.providerPaymentId,
          webhookEventId: eventId || undefined,
        },
      }),
      prisma.appointment.update({
        where: { id: payment.appointmentId },
        data: {
          status: targetStatus,
          holdExpiresAt: null,
        },
      }),
    ]);
  } else if (payload.event === "payment.failed") {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: "FAILED",
        webhookEventId: eventId || undefined,
      },
    });
  }

  return NextResponse.json({ ok: true });
}
