import { NextResponse } from "next/server";
import { getPublicServices } from "@/lib/db/public-queries";

export async function GET() {
  try {
    const services = await getPublicServices();
    return NextResponse.json({ services });
  } catch (error) {
    console.error("[GET /api/services]", error);
    return NextResponse.json({ error: "Unable to load services." }, { status: 500 });
  }
}
