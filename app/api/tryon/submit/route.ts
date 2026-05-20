import { NextRequest, NextResponse } from "next/server";

const VM1_API_URL = process.env.VM1_API_URL || "http://135.235.152.139:8000";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const res = await fetch(`${VM1_API_URL}/api/tryon/submit`, {
      method: "POST",
      body: formData,
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("TryOn submit proxy error:", err);
    return NextResponse.json(
      { error: "Failed to reach upstream API" },
      { status: 502 }
    );
  }
}
