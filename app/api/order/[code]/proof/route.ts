import { NextResponse } from "next/server";
import { one, run } from "@/lib/db";
import { sniffImage } from "@/lib/media";

export const dynamic = "force-dynamic";

// رفع صورة التحويل لطلب معلّق بطريقة دفع يدوية (كود الطلب هو مفتاح الوصول)
export async function POST(req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const o = await one<{ id: number; status: string; payment_method: string; hold_expires_at: string }>("SELECT id,status,payment_method,hold_expires_at FROM orders WHERE code=?", [code.toUpperCase()]);
  if (!o || o.status !== "pending" || o.payment_method === "fawaterk") return NextResponse.json({ error: "Order not open for proof" }, { status: 404 });
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File) || file.size < 1 || file.size > 6 * 1024 * 1024) return NextResponse.json({ error: "Max 6MB" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(buf);
  if (!mime || mime === "image/gif") return NextResponse.json({ error: "JPG / PNG / WebP only" }, { status: 415 });
  const r = await run("INSERT INTO media (filename,mime,size,data) VALUES (?,?,?,?)", [`proof-${code}`.slice(0, 250), mime, buf.length, buf]);
  await run("UPDATE orders SET proof_url=?, proof_at=NOW() WHERE id=?", [`/media/${r.insertId}`, o.id]);
  return NextResponse.json({ ok: true, url: `/media/${r.insertId}` });
}

// عرض صورة الإيصال لصاحب الطلب (بكود الطلب) — الصور نفسها مقفولة في /media
export async function GET(_req: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const o = await one<{ proof_url: string | null }>("SELECT proof_url FROM orders WHERE code=?", [code.toUpperCase()]);
  const id = Number(o?.proof_url?.split("/").pop());
  const m = Number.isInteger(id) && id > 0 ? await one<{ mime: string; data: Buffer; size: number }>("SELECT mime,data,size FROM media WHERE id=? AND filename LIKE 'proof-%'", [id]) : undefined;
  if (!m) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(m.data), { headers: { "Content-Type": m.mime, "Content-Length": String(m.size), "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
