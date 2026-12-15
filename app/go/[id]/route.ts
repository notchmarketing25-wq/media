import { one, run } from "@/lib/db";

export const dynamic = "force-dynamic";

// Location نسبي عشان ما نعتمدش على عنوان السيرفر الداخلي خلف البروكسي
const redirect = (to: string) => new Response(null, { status: 302, headers: { Location: to } });

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const ad = Number.isInteger(id) ? await one<{ link_url: string | null }>("SELECT link_url FROM ads WHERE id=?", [id]) : undefined;
  if (!ad) return redirect("/");
  await run("UPDATE ads SET clicks=clicks+1 WHERE id=?", [id]);
  const target = (ad.link_url || "/advertise").trim();
  if (/^https?:\/\//i.test(target)) return redirect(target);
  return redirect(/^\/(?![\/\\])/.test(target) ? target : `/${target.replace(/^[\/\\]+/, "")}`);
}
