import { one } from "@/lib/db";

export const dynamic = "force-dynamic";
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, "").slice(0, 15); // YYYYMMDDTHHMMSS (floating)

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await one<{ title_en: string; desc_en: string | null; venue_en: string | null; starts_at: string }>("SELECT title_en,desc_en,venue_en,starts_at FROM events WHERE slug=? AND status='published'", [slug]);
  if (!e) return new Response("Not found", { status: 404 });
  const start = new Date(e.starts_at.replace(" ", "T") + "Z");
  const end = new Date(start.getTime() + 3 * 3600_000);
  const url = new URL(req.url);
  const host = req.headers.get("x-forwarded-host") ?? url.host;
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//NOTCH Media//EN", "BEGIN:VEVENT", `UID:${slug}@${host}`, `DTSTAMP:${fmt(new Date())}Z`,
    `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`, `SUMMARY:${esc(e.title_en)}`, `LOCATION:${esc(e.venue_en ?? "")}`, `DESCRIPTION:${esc((e.desc_en ?? "").slice(0, 500))}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${slug}.ics"` } });
}
