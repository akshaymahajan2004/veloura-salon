import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { checkRateLimit, getClientIp } from "@/lib/auth/rate-limit";
import { contactSchema } from "@/lib/validation/schemas";
import { prisma } from "@/lib/db/prisma";
import { getPublicBusinessSettings } from "@/lib/db/public-queries";
import { buildContactInquiryEmail } from "@/lib/email/templates";
import { dispatchAndLogEmail } from "@/lib/email/service";

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const rate = checkRateLimit(`contact:${ip}`, 6, 15 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many messages sent recently. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Please verify all fields.", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 16);

  await prisma.contactSubmission.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone || null,
      subject: parsed.data.subject,
      message: parsed.data.message,
      ipHash,
    },
  });

  const settings = await getPublicBusinessSettings();
  const recipient = process.env.SALON_NOTIFICATION_EMAIL?.trim() || settings.email;
  const rendered = buildContactInquiryEmail({
    salonName: settings.salonName,
    salonAddress: settings.address,
    salonPhone: settings.phone,
    salonEmail: settings.email,
    name: parsed.data.name,
    email: parsed.data.email,
    phone: parsed.data.phone,
    subject: parsed.data.subject,
    message: parsed.data.message,
  });

  const emailRes = await dispatchAndLogEmail({
    recipientEmail: recipient,
    templateType: "CONTACT_INQUIRY",
    rendered,
    salonName: settings.salonName,
  });

  return NextResponse.json(
    {
      message: "Your inquiry has been received by our studio concierge.",
      emailDelivered: emailRes.delivered,
    },
    { status: 201 }
  );
}
