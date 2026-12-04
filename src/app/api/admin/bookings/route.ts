import { NextRequest, NextResponse } from "next/server";
import type { AppointmentStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { BookingError, createBookingTransactional } from "@/lib/booking/service";
import { sendBookingLifecycleEmails } from "@/lib/email/service";
import { recordAuditLog } from "@/lib/auth/audit";
import { getClientIp } from "@/lib/auth/rate-limit";

const manualBookingSchema = z.object({
  serviceId: z.string().min(1),
  stylistId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startIso: z.string().datetime(),
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(6).max(24),
  notes: z.string().trim().max(500).optional(),
});

export async function GET(request: NextRequest) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status") || "";
    const stylistId = searchParams.get("stylistId") || "";
    const serviceId = searchParams.get("serviceId") || "";
    const dateFrom = searchParams.get("dateFrom") || "";
    const dateTo = searchParams.get("dateTo") || "";
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(10, Number(searchParams.get("limit") || "25")));

    const where: Prisma.AppointmentWhereInput = {
      ...(status ? { status: status as AppointmentStatus } : {}),
      ...(stylistId ? { stylistId } : {}),
      ...(serviceId ? { serviceId } : {}),
      ...(dateFrom || dateTo
        ? {
            startAt: {
              ...(dateFrom ? { gte: new Date(`${dateFrom}T00:00:00Z`) } : {}),
              ...(dateTo ? { lte: new Date(`${dateTo}T23:59:59Z`) } : {}),
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { bookingRef: { contains: search, mode: "insensitive" } },
              { customer: { fullName: { contains: search, mode: "insensitive" } } },
              { customer: { email: { contains: search, mode: "insensitive" } } },
              { customer: { phone: { contains: search, mode: "insensitive" } } },
            ],
          }
        : {}),
    };

    const [total, bookings] = await Promise.all([
      prisma.appointment.count({ where }),
      prisma.appointment.findMany({
        where,
        include: {
          customer: true,
          service: true,
          stylist: true,
          payments: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: { startAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({ total, page, limit, bookings });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[GET /api/admin/bookings]", error);
    return NextResponse.json({ error: "Unable to load bookings." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin();
    const body = await request.json().catch(() => null);
    const parsed = manualBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid manual booking payload." }, { status: 400 });
    }

    const booking = await createBookingTransactional({
      serviceId: parsed.data.serviceId,
      stylistId: parsed.data.stylistId,
      dateStr: parsed.data.date,
      startIso: parsed.data.startIso,
      fullName: parsed.data.fullName,
      email: parsed.data.email,
      phone: parsed.data.phone,
      preferredContact: "EMAIL",
      notes: parsed.data.notes,
      adminOverride: true,
    });

    await sendBookingLifecycleEmails({
      appointmentId: booking.appointmentId,
      rawManageToken: booking.rawManageToken,
      event: "CREATED",
    });

    await recordAuditLog({
      adminUserId: admin.sub,
      action: "ADMIN_BOOKING_CREATED",
      entityType: "Appointment",
      entityId: booking.appointmentId,
      details: { bookingRef: booking.bookingRef },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(booking, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[POST /api/admin/bookings]", error);
    return NextResponse.json({ error: "Unable to create appointment." }, { status: 500 });
  }
}
