import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { stylistUpsertSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils/format";
import { recordAuditLog } from "@/lib/auth/audit";
import { getClientIp } from "@/lib/auth/rate-limit";

export async function GET() {
  try {
    await requireAdmin();
    const [stylists, services] = await Promise.all([
      prisma.stylist.findMany({
        include: {
          services: { select: { serviceId: true } },
          schedules: { orderBy: { dayOfWeek: "asc" } },
          breaks: { orderBy: { dayOfWeek: "asc" } },
          timeOffs: { orderBy: { startAt: "desc" } },
        },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      }),
      prisma.service.findMany({
        where: { isActive: true },
        select: { id: true, name: true },
        orderBy: { displayOrder: "asc" },
      }),
    ]);

    return NextResponse.json({ stylists, services });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to load stylists." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const body = await request.json().catch(() => null);
    const parsed = stylistUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid stylist details." }, { status: 400 });
    }

    const baseSlug = slugify(parsed.data.slug || parsed.data.name);
    const existing = await prisma.stylist.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const stylist = await prisma.stylist.create({
      data: {
        name: parsed.data.name,
        slug,
        role: parsed.data.role,
        bio: parsed.data.bio,
        portraitUrl: parsed.data.portraitUrl ?? null,
        specializations: parsed.data.specializations,
        experienceLabel: parsed.data.experienceLabel ?? null,
        instagramUrl: parsed.data.instagramUrl ?? null,
        isActive: parsed.data.isActive,
        displayOrder: parsed.data.displayOrder,
        ...(parsed.data.serviceIds?.length
          ? {
              services: {
                create: parsed.data.serviceIds.map((serviceId) => ({ serviceId })),
              },
            }
          : {}),
        schedules: {
          create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
            dayOfWeek,
            isWorking: dayOfWeek !== 1,
            startTime: "10:00",
            endTime: "20:00",
          })),
        },
      },
      include: { services: true, schedules: true, breaks: true, timeOffs: true },
    });

    await recordAuditLog({
      adminUserId: admin.sub,
      action: "STYLIST_CREATED",
      entityType: "Stylist",
      entityId: stylist.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ stylist }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to create stylist." }, { status: 500 });
  }
}
