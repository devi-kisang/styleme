import { NextRequest, NextResponse } from "next/server";

const VM1_API_URL = process.env.VM1_API_URL || "http://135.235.152.139:8000";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const res = await fetch(`${VM1_API_URL}/api/stylist/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    // If backend supports SSE streaming, pipe it through
    if (res.headers.get("content-type")?.includes("text/event-stream")) {
      return new Response(res.body, {
        status: res.status,
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
        },
      });
    }

    // Non-streaming JSON fallback
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error("Stylist chat proxy error:", err);
    return NextResponse.json(
      { error: "Failed to reach upstream API" },
      { status: 502 }
    );
  }
}