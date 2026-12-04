import { NextResponse } from "next/server";
import { getPublicStylistBySlug } from "@/lib/db/public-queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const data = await getPublicStylistBySlug(slug);
    if (!data) {
      return NextResponse.json({ error: "Stylist not found." }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error("[GET /api/stylists/[slug]]", error);
    return NextResponse.json({ error: "Unable to load stylist." }, { status: 500 });
  }
}
