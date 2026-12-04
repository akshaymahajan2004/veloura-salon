import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { stylistUpsertSchema } from "@/lib/validation/schemas";
import { recordAuditLog } from "@/lib/auth/audit";
import { getClientIp } from "@/lib/auth/rate-limit";

const schedulePatchSchema = stylistUpsertSchema.partial().extend({
  schedules: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        isWorking: z.boolean(),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
      })
    )
    .optional(),
  breaks: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        startTime: z.string().regex(/^\d{2}:\d{2}$/),
        endTime: z.string().regex(/^\d{2}:\d{2}$/),
        label: z.string().max(60).default("Break"),
      })
    )
    .optional(),
  addTimeOff: z
    .object({
      startAt: z.string().datetime(),
      endAt: z.string().datetime(),
      reason: z.string().max(200).optional(),
    })
    .optional(),
  removeTimeOffId: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = schedulePatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid stylist update payload." }, { status: 400 });
    }

    const { serviceIds, schedules, breaks, addTimeOff, removeTimeOffId, ...fields } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      if (serviceIds !== undefined) {
        await tx.stylistService.deleteMany({ where: { stylistId: id } });
        if (serviceIds.length > 0) {
          await tx.stylistService.createMany({
            data: serviceIds.map((serviceId) => ({ stylistId: id, serviceId })),
          });
        }
      }

      if (schedules) {
        for (const s of schedules) {
          await tx.stylistSchedule.upsert({
            where: { stylistId_dayOfWeek: { stylistId: id, dayOfWeek: s.dayOfWeek } },
            update: { isWorking: s.isWorking, startTime: s.startTime, endTime: s.endTime },
            create: {
              stylistId: id,
              dayOfWeek: s.dayOfWeek,
              isWorking: s.isWorking,
              startTime: s.startTime,
              endTime: s.endTime,
            },
          });
        }
      }

      if (breaks !== undefined) {
        await tx.stylistBreak.deleteMany({ where: { stylistId: id } });
        if (breaks.length > 0) {
          await tx.stylistBreak.createMany({
            data: breaks.map((b) => ({ stylistId: id, ...b })),
          });
        }
      }

      if (addTimeOff) {
        await tx.stylistTimeOff.create({
          data: {
            stylistId: id,
            startAt: new Date(addTimeOff.startAt),
            endAt: new Date(addTimeOff.endAt),
            reason: addTimeOff.reason || null,
          },
        });
      }

      if (removeTimeOffId) {
        await tx.stylistTimeOff.deleteMany({ where: { id: removeTimeOffId, stylistId: id } });
      }

      return tx.stylist.update({
        where: { id },
        data: fields,
        include: { services: true, schedules: true, breaks: true, timeOffs: true },
      });
    });

    await recordAuditLog({
      adminUserId: admin.sub,
      action: "STYLIST_UPDATED",
      entityType: "Stylist",
      entityId: id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ stylist: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to update stylist." }, { status: 500 });
  }
}
