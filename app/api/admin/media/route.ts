import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { q, run } from "@/lib/db";

export const dynamic = "force-dynamic";
const MAX = 5 * 1024 * 1024;

function sniff(b: Buffer): string | null {
  if (b[0] === 0xff && b[1] === 0xd8) return "image/jpeg";
  if (b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "image/png";
  if (b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP") return "image/webp";
  if (b.subarray(0, 4).toString() === "GIF8") return "image/gif";
  return null;
}

export async function GET() {
  if (!(await getUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const items = await q("SELECT id, filename, size, created_at FROM media ORDER BY id DESC LIMIT 300");
  return NextResponse.json({ items });
}

export async function POST(req: Request) {
  if (!(await getUser())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const fd = await req.formData().catch(() => null);
  const file = fd?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "no file" }, { status: 400 });
  if (file.size > MAX) return NextResponse.json({ error: "الملف أكبر من 5MB" }, { status: 413 });
  const buf = Buffer.from(await file.arrayBuffer());
  const mime = sniff(buf);
  if (!mime) return NextResponse.json({ error: "نوع الملف غير مدعوم (JPG/PNG/WebP/GIF فقط)" }, { status: 415 });
  const r = await run("INSERT INTO media (filename,mime,size,data) VALUES (?,?,?,?)", [file.name.slice(0, 250), mime, buf.length, buf]);
  return NextResponse.json({ id: r.insertId, url: `/media/${r.insertId}`, filename: file.name, size: buf.length });
}
