import { NextRequest, NextResponse } from "next/server";
import { processDueAppointmentReminders } from "@/lib/email/service";

export async function POST(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  if (!cronSecret || token !== cronSecret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const result = await processDueAppointmentReminders();
  return NextResponse.json({ ok: true, ...result });
}

export { POST as GET };