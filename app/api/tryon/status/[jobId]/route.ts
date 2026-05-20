import { NextRequest, NextResponse } from "next/server";

const VM1_API_URL = process.env.VM1_API_URL || "http://135.235.152.139:8000";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const { jobId } = await params;

  try {
    const res = await fetch(`${VM1_API_URL}/api/tryon/status/${jobId}`, {
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("TryOn status proxy error:", err);
    return NextResponse.json(
      { error: "Failed to reach upstream API" },
      { status: 502 }
    );
  }
}
