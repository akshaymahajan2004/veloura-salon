import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";

const transformSchema = z.object({
  title: z.string().trim().min(2).max(120),
  beforeImageUrl: z.string().trim().min(1).max(500),
  afterImageUrl: z.string().trim().min(1).max(500),
  serviceType: z.string().trim().min(2).max(100),
  stylistId: z.string().nullable().optional(),
  description: z.string().trim().max(400).nullable().optional(),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
    const items = await prisma.transformation.findMany({
      include: { stylist: { select: { id: true, name: true } } },
      orderBy: [{ displayOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ items });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to load transformations." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(["OWNER", "MANAGER"]);
    const body = await request.json().catch(() => null);
    const parsed = transformSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid transformation fields." }, { status: 400 });
    }
    const item = await prisma.transformation.create({
      data: { ...parsed.data, stylistId: parsed.data.stylistId || null },
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to create transformation." }, { status: 500 });
  }
}
