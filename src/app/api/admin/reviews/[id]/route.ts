import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";

const patchSchema = z.object({
  customerName: z.string().trim().min(2).max(100).optional(),
  rating: z.number().int().min(1).max(5).optional(),
  reviewText: z.string().trim().min(10).max(1000).optional(),
  source: z.string().trim().max(80).nullable().optional(),
  isApproved: z.boolean().optional(),
  isVisible: z.boolean().optional(),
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
      return NextResponse.json({ error: "Invalid review update." }, { status: 400 });
    }
    const review = await prisma.testimonial.update({ where: { id }, data: parsed.data });
    return NextResponse.json({ review });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to update review." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;
    await prisma.testimonial.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to delete review." }, { status: 500 });
  }
}
