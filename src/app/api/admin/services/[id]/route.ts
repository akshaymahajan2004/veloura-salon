import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { serviceUpsertSchema } from "@/lib/validation/schemas";
import { recordAuditLog } from "@/lib/auth/audit";
import { getClientIp } from "@/lib/auth/rate-limit";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = serviceUpsertSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid service update." }, { status: 400 });
    }

    const { stylistIds, ...fields } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      if (stylistIds !== undefined) {
        await tx.stylistService.deleteMany({ where: { serviceId: id } });
        if (stylistIds.length > 0) {
          await tx.stylistService.createMany({
            data: stylistIds.map((stylistId) => ({ serviceId: id, stylistId })),
          });
        }
      }
      return tx.service.update({
        where: { id },
        data: fields,
        include: { category: true, stylistServices: true },
      });
    });

    await recordAuditLog({
      adminUserId: admin.sub,
      action: "SERVICE_UPDATED",
      entityType: "Service",
      entityId: id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ service: updated });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to update service." }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;

    const appointmentCount = await prisma.appointment.count({ where: { serviceId: id } });
    if (appointmentCount > 0) {
      // Archive instead of destroying appointment history
      const archived = await prisma.service.update({
        where: { id },
        data: { isActive: false, bookingEnabled: false },
      });
      await recordAuditLog({
        adminUserId: admin.sub,
        action: "SERVICE_ARCHIVED",
        entityType: "Service",
        entityId: id,
        ipAddress: getClientIp(request),
      });
      return NextResponse.json({ archived: true, service: archived });
    }

    await prisma.service.delete({ where: { id } });
    await recordAuditLog({
      adminUserId: admin.sub,
      action: "SERVICE_DELETED",
      entityType: "Service",
      entityId: id,
      ipAddress: getClientIp(request),
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to delete service." }, { status: 500 });
  }
}
