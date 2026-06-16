const AGENT_URL = process.env.AGENT_SERVICE_URL || "http://127.0.0.1:8001";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const body = await req.json();

  try {
    const agentRes = await fetch(`${AGENT_URL}/chat/stream`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!agentRes.ok) {
      const err = await agentRes.text();
      return new Response(JSON.stringify({ error: err }), { status: agentRes.status });
    }

    return new Response(agentRes.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch {
    return new Response(
      JSON.stringify({
        error: "Agent service unavailable. Start it with: npm run dev:agent",
      }),
      { status: 503 }
    );
  }
}
