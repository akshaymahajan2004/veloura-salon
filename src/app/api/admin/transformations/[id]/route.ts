import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";

const patchSchema = z.object({
  title: z.string().trim().min(2).max(120).optional(),
  beforeImageUrl: z.string().trim().min(1).max(500).optional(),
  afterImageUrl: z.string().trim().min(1).max(500).optional(),
  serviceType: z.string().trim().min(2).max(100).optional(),
  stylistId: z.string().nullable().optional(),
  description: z.string().trim().max(400).nullable().optional(),
  displayOrder: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = patchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid transformation update." }, { status: 400 });
    }
    const item = await prisma.transformation.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ item });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to update transformation." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;
    await prisma.transformation.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to delete transformation." }, { status: 500 });
  }
}
