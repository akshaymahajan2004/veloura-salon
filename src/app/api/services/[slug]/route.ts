import { NextResponse } from "next/server";
import { getPublicServiceBySlug } from "@/lib/db/public-queries";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const data = await getPublicServiceBySlug(slug);
    if (!data) {
      return NextResponse.json({ error: "Service not found." }, { status: 404 });
    }
    return NextResponse.json(data);
  } catch (error) {
    console.error("[GET /api/services/[slug]]", error);
    return NextResponse.json({ error: "Unable to load service." }, { status: 500 });
  }
}
