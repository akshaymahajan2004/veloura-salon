import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { retryEmailNotification } from "@/lib/email/service";

export async function GET() {
  try {
    await requireAdmin();
    const notifications = await prisma.emailNotification.findMany({
      orderBy: { createdAt: "desc" },
      take: 60,
      select: {
        id: true,
        appointmentId: true,
        recipientEmail: true,
        templateType: true,
        subject: true,
        status: true,
        attempts: true,
        errorMessage: true,
        sentAt: true,
        createdAt: true,
      },
    });
    return NextResponse.json({ notifications });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to load email logs." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin();
    const body = (await request.json().catch(() => null)) as { notificationId?: string } | null;
    if (!body?.notificationId) {
      return NextResponse.json({ error: "notificationId is required." }, { status: 400 });
    }
    const result = await retryEmailNotification(body.notificationId);
    return NextResponse.json(result, { status: result.delivered ? 200 : 502 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to retry email." }, { status: 500 });
  }
}
