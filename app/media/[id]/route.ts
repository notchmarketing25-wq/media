import { one } from "@/lib/db";
import { getUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const m = Number.isInteger(id) ? await one<{ mime: string; data: Buffer; size: number; filename: string }>("SELECT mime,data,size,filename FROM media WHERE id=?", [id]) : undefined;
  if (!m) return new Response("Not found", { status: 404 });
  // صور إيصالات التحويل خاصة: الأدمن فقط (العميل بيشوفها من صفحة طلبه)
  if (m.filename.startsWith("proof-") && !(await getUser())) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(m.data), {
    headers: { "Content-Type": m.mime, "Content-Length": String(m.size), "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
