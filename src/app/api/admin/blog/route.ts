import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { AuthError, requireAdmin } from "@/lib/auth/session";
import { calculateReadingTimeMinutes, slugify } from "@/lib/utils/format";

const postSchema = z.object({
  title: z.string().trim().min(4).max(180),
  slug: z.string().trim().max(180).optional(),
  excerpt: z.string().trim().min(10).max(400),
  content: z.string().trim().min(20),
  coverImageUrl: z.string().trim().max(500).nullable().optional(),
  categoryId: z.string().min(1),
  authorName: z.string().trim().min(2).max(100),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
  seoTitle: z.string().trim().max(160).nullable().optional(),
  seoDescription: z.string().trim().max(300).nullable().optional(),
});

export async function GET() {
  try {
    await requireAdmin();
    const [posts, categories] = await Promise.all([
      prisma.blogPost.findMany({
        include: { category: true },
        orderBy: { createdAt: "desc" },
      }),
      prisma.blogCategory.findMany({ orderBy: { name: "asc" } }),
    ]);
    return NextResponse.json({ posts, categories });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to load blog posts." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(["OWNER", "MANAGER"]);
    const body = await request.json().catch(() => null);
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid article fields." }, { status: 400 });
    }

    const baseSlug = slugify(parsed.data.slug || parsed.data.title);
    const existing = await prisma.blogPost.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const post = await prisma.blogPost.create({
      data: {
        title: parsed.data.title,
        slug,
        excerpt: parsed.data.excerpt,
        content: parsed.data.content,
        coverImageUrl: parsed.data.coverImageUrl ?? null,
        categoryId: parsed.data.categoryId,
        authorName: parsed.data.authorName,
        status: parsed.data.status,
        publishedAt: parsed.data.status === "PUBLISHED" ? new Date() : null,
        readingTimeMinutes: calculateReadingTimeMinutes(parsed.data.content),
        seoTitle: parsed.data.seoTitle ?? null,
        seoDescription: parsed.data.seoDescription ?? null,
      },
      include: { category: true },
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json({ error: "Unable to create article." }, { status: 500 });
  }
}
