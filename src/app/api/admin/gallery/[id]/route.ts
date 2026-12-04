import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { recordAuditLog } from "@/lib/auth/audit";

const patchSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(2).max(60).optional(),
  imageUrl: z.string().trim().min(1).max(500).optional(),
  description: z.string().trim().max(400).nullable().optional(),
  stylistId: z.string().nullable().optional(),
  isFeatured: z.boolean().optional(),
  displayOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid gallery update." }, { status: 400 });
    }
    const item = await prisma.galleryImage.update({ where: { id }, data: parsed.data });
    await recordAuditLog({
      adminUserId: admin.sub,
      action: "GALLERY_UPDATED",
      entityType: "GalleryImage",
      entityId: id,
    });
    return NextResponse.json({ item });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to update gallery item." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;
    await prisma.galleryImage.delete({ where: { id } });
    await recordAuditLog({
      adminUserId: admin.sub,
      action: "GALLERY_DELETED",
      entityType: "GalleryImage",
      entityId: id,
    });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to delete gallery item." }, { status: 500 });
  }
}
