import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { businessSettingsUpdateSchema } from "@/lib/validation/schemas";
import { recordAuditLog } from "@/lib/auth/audit";
import { getClientIp } from "@/lib/auth/rate-limit";

const payloadSchema = z.object({
  settings: businessSettingsUpdateSchema.partial().optional(),
  hours: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        isOpen: z.boolean(),
        openTime: z.string().regex(/^\d{2}:\d{2}$/),
        closeTime: z.string().regex(/^\d{2}:\d{2}$/),
      })
    )
    .optional(),
  addHoliday: z
    .object({
      dateStr: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      name: z.string().trim().min(2).max(120),
      isClosed: z.boolean().default(true),
      openTime: z.string().nullable().optional(),
      closeTime: z.string().nullable().optional(),
    })
    .optional(),
  removeHolidayId: z.string().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const [settings, hours, holidays] = await Promise.all([
      prisma.businessSetting.findUnique({ where: { id: "default" } }),
      prisma.salonBusinessHours.findMany({ orderBy: { dayOfWeek: "asc" } }),
      prisma.holiday.findMany({ orderBy: { dateStr: "asc" } }),
    ]);

    return NextResponse.json({ settings, hours, holidays });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to load business settings." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const body = await request.json().catch(() => null);
    const parsed = payloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid settings payload.", issues: parsed.error.flatten() },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      if (parsed.data.settings) {
        await tx.businessSetting.upsert({
          where: { id: "default" },
          update: parsed.data.settings,
          create: { id: "default", ...parsed.data.settings },
        });
      }

      if (parsed.data.hours) {
        for (const h of parsed.data.hours) {
          await tx.salonBusinessHours.upsert({
            where: { dayOfWeek: h.dayOfWeek },
            update: { isOpen: h.isOpen, openTime: h.openTime, closeTime: h.closeTime },
            create: h,
          });
        }
      }

      if (parsed.data.addHoliday) {
        await tx.holiday.upsert({
          where: { dateStr: parsed.data.addHoliday.dateStr },
          update: parsed.data.addHoliday,
          create: parsed.data.addHoliday,
        });
      }

      if (parsed.data.removeHolidayId) {
        await tx.holiday.deleteMany({ where: { id: parsed.data.removeHolidayId } });
      }
    });

    await recordAuditLog({
      adminUserId: admin.sub,
      action: "SETTINGS_UPDATED",
      entityType: "BusinessSetting",
      entityId: "default",
      ipAddress: getClientIp(request),
    });

    const [settings, hours, holidays] = await Promise.all([
      prisma.businessSetting.findUnique({ where: { id: "default" } }),
      prisma.salonBusinessHours.findMany({ orderBy: { dayOfWeek: "asc" } }),
      prisma.holiday.findMany({ orderBy: { dateStr: "asc" } }),
    ]);

    return NextResponse.json({ settings, hours, holidays });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to save business settings." }, { status: 500 });
  }
}
