import { NextRequest, NextResponse } from "next/server";

const VM1_API_URL = process.env.VM1_API_URL || "http://135.235.152.139:8000";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit  = searchParams.get("limit")  ?? "30";
  const offset = searchParams.get("offset") ?? "0";
  const color  = searchParams.get("color")  ?? "";

  const params = new URLSearchParams({ limit, offset });
  if (color) params.set("color", color);

  try {
    const res = await fetch(`${VM1_API_URL}/api/garments?${params.toString()}`, {
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("Garments proxy error:", err);
    return NextResponse.json(
      { error: "Failed to reach upstream API" },
      { status: 502 }
    );
  }
}