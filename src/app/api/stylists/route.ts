import { NextResponse } from "next/server";
import { getPublicStylists } from "@/lib/db/public-queries";

export async function GET() {
  try {
    const stylists = await getPublicStylists(true);
    return NextResponse.json({ stylists });
  } catch (error) {
    console.error("[GET /api/stylists]", error);
    return NextResponse.json({ error: "Unable to load stylists." }, { status: 500 });
  }
}
