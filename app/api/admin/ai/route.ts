import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { AiError, suggestTiers, translate, write, type WriteKind } from "@/lib/ai";

export const dynamic = "force-dynamic";
const hits = new Map<number, number[]>();

export async function POST(req: Request) {
  const u = await getUser();
  if (!u) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const now = Date.now(), list = (hits.get(u.id) ?? []).filter((t) => now - t < 60_000);
  if (list.length >= 20) return NextResponse.json({ error: "Too many AI requests, wait a minute." }, { status: 429 });
  hits.set(u.id, [...list, now]);
  const b = await req.json().catch(() => ({}));
  const ctx: Record<string, string> = {};
  for (const [k, v] of Object.entries(b.context ?? {})) if (typeof v === "string" && v.trim()) ctx[k.slice(0, 40)] = v.slice(0, 1500);
  try {
    if (b.task === "translate") {
      const text = String(b.text ?? "").slice(0, 6000);
      if (!text.trim()) return NextResponse.json({ error: "Nothing to translate" }, { status: 400 });
      return NextResponse.json({ text: await translate(text, b.to === "ar" ? "ar" : "en") });
    }
    if (b.task === "write") return NextResponse.json({ text: await write(String(b.kind) as WriteKind, b.lang === "ar" ? "ar" : "en", ctx) });
    if (b.task === "tiers") return NextResponse.json({ tiers: await suggestTiers(ctx) });
    return NextResponse.json({ error: "bad task" }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: e instanceof AiError ? e.message : "AI request failed" }, { status: 502 });
  }
}
