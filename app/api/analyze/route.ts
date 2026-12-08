import { NextResponse } from "next/server";
import { analyze, MAX_INPUT } from "@/lib/analyze";
import { aiAvailable, analyzeWithAI } from "@/lib/llm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Simple in-memory rate limit: 20 requests per minute per IP.
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 20;
}

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  if (limited(ip)) return NextResponse.json({ error: "Too many requests. Please wait a minute." }, { status: 429 });

  let body: { request?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }
  const text = typeof body.request === "string" ? body.request.trim() : "";
  if (text.length < 5) return NextResponse.json({ error: "Please paste a project request (at least a few words)." }, { status: 400 });
  if (text.length > MAX_INPUT) return NextResponse.json({ error: `Requests are limited to ${MAX_INPUT} characters.` }, { status: 413 });

  try {
    const result = await analyze(text, aiAvailable() ? (t) => analyzeWithAI(t) : undefined);
    // Nothing is stored: the request lives only for this response.
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Something went wrong while reviewing the request." }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ ok: true, ai: aiAvailable() });
}
