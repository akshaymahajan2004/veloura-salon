import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { serviceUpsertSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/utils/format";
import { recordAuditLog } from "@/lib/auth/audit";
import { getClientIp } from "@/lib/auth/rate-limit";

export async function GET() {
  try {
    await requireAdmin();
    const [categories, services, stylists] = await Promise.all([
      prisma.serviceCategory.findMany({ orderBy: { displayOrder: "asc" } }),
      prisma.service.findMany({
        include: {
          category: true,
          stylistServices: { select: { stylistId: true } },
        },
        orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      }),
      prisma.stylist.findMany({
        select: { id: true, name: true, isActive: true },
        orderBy: { displayOrder: "asc" },
      }),
    ]);

    return NextResponse.json({ categories, services, stylists });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to load services." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const body = await request.json().catch(() => null);
    const parsed = serviceUpsertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid service details.", issues: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const baseSlug = slugify(parsed.data.slug || parsed.data.name);
    const existingSlug = await prisma.service.findUnique({ where: { slug: baseSlug } });
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const service = await prisma.service.create({
      data: {
        name: parsed.data.name,
        slug: finalSlug,
        categoryId: parsed.data.categoryId,
        description: parsed.data.description,
        inclusions: parsed.data.inclusions,
        imageUrl: parsed.data.imageUrl ?? null,
        priceMinor: parsed.data.priceMinor,
        discountedPriceMinor: parsed.data.discountedPriceMinor ?? null,
        durationMinutes: parsed.data.durationMinutes,
        bufferMinutes: parsed.data.bufferMinutes,
        isFeatured: parsed.data.isFeatured,
        bookingEnabled: parsed.data.bookingEnabled,
        isActive: parsed.data.isActive,
        displayOrder: parsed.data.displayOrder,
        ...(parsed.data.stylistIds?.length
          ? {
              stylistServices: {
                create: parsed.data.stylistIds.map((stylistId) => ({ stylistId })),
              },
            }
          : {}),
      },
      include: { category: true, stylistServices: true },
    });

    await recordAuditLog({
      adminUserId: admin.sub,
      action: "SERVICE_CREATED",
      entityType: "Service",
      entityId: service.id,
      details: { name: service.name },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[POST /api/admin/services]", error);
    return NextResponse.json({ error: "Unable to create service." }, { status: 500 });
  }
}
