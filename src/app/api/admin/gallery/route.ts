import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/auth/audit";

const gallerySchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(60),
  imageUrl: z.string().trim().min(1).max(500),
  description: z.string().trim().max(400).nullable().optional(),
  stylistId: z.string().nullable().optional(),
  isFeatured: z.boolean().default(false),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
    const items = await prisma.galleryImage.findMany({
      include: { stylist: { select: { id: true, name: true } } },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ items });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to load gallery." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const body = await request.json().catch(() => null);
    const parsed = gallerySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid gallery item." }, { status: 400 });
    }

    const item = await prisma.galleryImage.create({
      data: {
        ...parsed.data,
        stylistId: parsed.data.stylistId || null,
      },
    });
    await recordAuditLog({
      adminUserId: admin.sub,
      action: "GALLERY_CREATED",
      entityType: "GalleryImage",
      entityId: item.id,
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to create gallery item." }, { status: 500 });
  }
}
