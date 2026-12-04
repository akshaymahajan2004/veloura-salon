import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { formatCurrency, formatDuration } from "@/lib/utils/format";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createBookingSchema, contactSchema } from "@/lib/validation/schemas";
import { generateAppointmentIcs } from "@/lib/booking/ics";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "@/lib/payments/razorpay";

describe("Formatting, Security & Validation", () => {
  it("formats integer minor units accurately", () => {
    expect(formatCurrency(240000, "INR")).toContain("2,400");
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(90)).toBe("1 hr 30 min");
  });

  it("hashes and verifies passwords via salted scrypt", () => {
    const hash = hashPassword("SecretPass!2026");
    expect(verifyPassword("SecretPass!2026", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("validates booking and contact payloads strictly", () => {
    const badBooking = createBookingSchema.safeParse({
      serviceId: "svc",
      stylistId: "any",
      date: "2026-12-10",
      startIso: "2026-12-10T05:00:00.000Z",
      fullName: "A",
      email: "not-an-email",
      phone: "123",
      acceptedPolicy: false,
    });
    expect(badBooking.success).toBe(false);

    const honeypotTriggered = contactSchema.safeParse({
      name: "Spam Bot",
      email: "bot@example.com",
      subject: "Promo",
      message: "Hello this is long enough text",
      website: "https://spam.example.com",
    });
    expect(honeypotTriggered.success).toBe(false);
  });

  it("generates valid ICS calendar event content", () => {
    const ics = generateAppointmentIcs({
      bookingRef: "VLR-2026-TEST",
      salonName: "Veloura",
      serviceName: "Bespoke Cut",
      stylistName: "Arjun Mehta",
      address: "42 Altamount Road",
      startAt: new Date("2026-12-10T05:00:00Z"),
      endAt: new Date("2026-12-10T06:00:00Z"),
    });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("UID:VLR-2026-TEST@veloura.studio");
    expect(ics).toContain("END:VCALENDAR");
  });

  it("verifies Razorpay payment and webhook HMAC signatures", () => {
    process.env.RAZORPAY_KEY_SECRET = "test_key_secret";
    process.env.RAZORPAY_WEBHOOK_SECRET = "test_webhook_secret";

    const sig = createHmac("sha256", "test_key_secret")
      .update("order_123|pay_456")
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        orderId: "order_123",
        paymentId: "pay_456",
        signature: sig,
      })
    ).toBe(true);

    expect(
      verifyRazorpayPaymentSignature({
        orderId: "order_123",
        paymentId: "pay_456",
        signature: "tampered",
      })
    ).toBe(false);

    const rawBody = JSON.stringify({ event: "payment.captured" });
    const whSig = createHmac("sha256", "test_webhook_secret").update(rawBody).digest("hex");
    expect(verifyRazorpayWebhookSignature(rawBody, whSig)).toBe(true);
  });
});
