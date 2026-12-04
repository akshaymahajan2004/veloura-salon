import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { calculateReadingTimeMinutes } from "@/lib/utils/format";

const patchSchema = z.object({
  title: z.string().trim().min(4).max(180).optional(),
  excerpt: z.string().trim().min(10).max(400).optional(),
  content: z.string().trim().min(20).optional(),
  coverImageUrl: z.string().trim().max(500).nullable().optional(),
  categoryId: z.string().min(1).optional(),
  authorName: z.string().trim().min(2).max(100).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(300).nullable().optional(),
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
      return NextResponse.json({ error: "Invalid article update." }, { status: 400 });
    }

    const existing = await prisma.blogPost.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Article not found." }, { status: 404 });
    }

    const post = await prisma.blogPost.update({
      where: { id },
      data: {
        ...parsed.data,
        ...(parsed.data.content
          ? { readingTimeMinutes: calculateReadingTimeMinutes(parsed.data.content) }
          : {}),
        ...(parsed.data.status === "PUBLISHED" && !existing.publishedAt
          ? { publishedAt: new Date() }
          : {}),
      },
      include: { category: true },
    });

    return NextResponse.json({ post });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to update article." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin(["OWNER", "MANAGER"]);
    const { id } = await context.params;
    await prisma.blogPost.delete({ where: { id } });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to delete article." }, { status: 500 });
  }
}
