// app/api/stylist/chat/route.ts
// Proxies to VM1 backend which then forwards to the Lightning AI A100 node.
// VM1 handles auth (X-API-Key) so this file never needs the secret key.

import { NextRequest, NextResponse } from "next/server";

const VM1_API_URL = process.env.VM1_API_URL || "http://135.235.152.139:8000";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const sessionId = request.headers.get("X-Session-ID");

    const headers: HeadersInit = { "Content-Type": "application/json" };
    if (sessionId) headers["X-Session-ID"] = sessionId;

    const res = await fetch(`${VM1_API_URL}/api/stylist/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    });

    // Always SSE from VM1
    const responseHeaders: HeadersInit = {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
      "X-Accel-Buffering": "no",
    };
    const upstreamSession = res.headers.get("X-Session-ID");
    if (upstreamSession) responseHeaders["X-Session-ID"] = upstreamSession;

    return new Response(res.body, { status: res.status, headers: responseHeaders });

  } catch (err) {
    console.error("Stylist proxy error:", err);
    // Return a graceful SSE error so the frontend doesn't crash
    const errorStream = new ReadableStream({
      start(controller) {
        const msg = JSON.stringify({ token: "Stylist is temporarily unavailable." });
        controller.enqueue(new TextEncoder().encode(`data: ${msg}\n\n`));
        controller.enqueue(new TextEncoder().encode(`data: [DONE]\n\n`));
        controller.close();
      },
    });
    return new Response(errorStream, {
      status: 200,
      headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" },
    });
  }
}