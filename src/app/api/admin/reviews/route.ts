import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";

const reviewSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  rating: z.number().int().min(1).max(5).default(5),
  reviewText: z.string().trim().min(10).max(1000),
  source: z.string().trim().max(80).nullable().optional(),
  isApproved: z.boolean().default(true),
  isVisible: z.boolean().default(true),
});

export async function GET() {
  try {
    await requireAdmin();
    const reviews = await prisma.testimonial.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json({ reviews });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to load reviews." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(["OWNER", "MANAGER"]);
    const body = await request.json().catch(() => null);
    const parsed = reviewSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid review fields." }, { status: 400 });
    }
    const review = await prisma.testimonial.create({ data: parsed.data });
    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to add review." }, { status: 500 });
  }
}
