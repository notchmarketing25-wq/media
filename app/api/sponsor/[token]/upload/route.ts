import { NextResponse } from "next/server";
import { one, run } from "@/lib/db";
import { sniffImage } from "@/lib/media";

export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const sp = await one<{ id: number; assets: string | null; status: string }>("SELECT id,assets,status FROM sponsors WHERE access_token=?", [token]);
  if (!sp || sp.status === "ended") return NextResponse.json({ error: "invalid link" }, { status: 404 });
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file"), kind = fd?.get("kind") === "logo" ? "logo" : "asset";
  if (!(file instanceof File) || file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "Max 4MB" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniffImage(buf);
  if (!mime) return NextResponse.json({ error: "JPG / PNG / WebP / GIF only" }, { status: 415 });
  const r = await run("INSERT INTO media (filename,mime,size,data) VALUES (?,?,?,?)", [`sponsor-${sp.id}-${file.name}`.slice(0, 250), mime, buf.length, buf]);
  const url = `/media/${r.insertId}`;
  if (kind === "logo") await run("UPDATE sponsors SET logo_url=? WHERE id=?", [url, sp.id]);
  else {
    let a: string[] = []; try { a = JSON.parse(sp.assets || "[]"); } catch { /* */ }
    await run("UPDATE sponsors SET assets=? WHERE id=?", [JSON.stringify([...a, url].slice(-30)), sp.id]);
  }
  return NextResponse.json({ ok: true, url });
}
