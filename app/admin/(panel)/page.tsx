import Link from "next/link";
import { q, one } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { PageHead, Badge, th, td, when } from "@/components/admin";
import { resources } from "@/lib/resources";
import { Icon } from "@/components/Icon";

const act: Record<string, string> = { create: "أضاف", update: "عدّل", delete: "حذف" };

export default async function Dashboard() {
  const user = await requireUser();
  const c = async (sql: string) => (await one<{ c: number }>(sql))?.c ?? 0;
  const [evPub, evUp, evDraft, nwPub, nwDraft, adAct, clicks, leadsNew, views] = await Promise.all([
    c("SELECT COUNT(*) c FROM events WHERE status='published'"),
    c("SELECT COUNT(*) c FROM events WHERE status='published' AND starts_at>=NOW()"),
    c("SELECT COUNT(*) c FROM events WHERE status='draft'"),
    c("SELECT COUNT(*) c FROM news WHERE status='published'"),
    c("SELECT COUNT(*) c FROM news WHERE status='draft'"),
    c("SELECT COUNT(*) c FROM ads WHERE status='active' AND (ends_at IS NULL OR ends_at>=NOW())"),
    c("SELECT COALESCE(SUM(clicks),0) c FROM ads"),
    c("SELECT COUNT(*) c FROM leads WHERE status='new'"),
    c("SELECT COALESCE(SUM(views),0) c FROM news"),
  ]);
  const sales = await one<{ rev: number; qty: number }>("SELECT COALESCE(SUM(total),0) rev, COALESCE(SUM(qty),0) qty FROM orders WHERE status='paid'");
  const evViews = await c("SELECT COALESCE(SUM(views),0) c FROM events");
  const topEv = await q<{ id: number; title_ar: string | null; title_en: string; views: number; book_views: number }>("SELECT id,title_ar,title_en,views,book_views FROM events ORDER BY views DESC LIMIT 5");
  const custs = await c("SELECT COUNT(*) c FROM customers");
  const pend = await c("SELECT COUNT(*) c FROM orders WHERE status='pending' AND hold_expires_at>NOW()");
  const topAds = await q<{ id: number; title_ar: string; advertiser: string; clicks: number; status: string }>("SELECT id,title_ar,advertiser,clicks,status FROM ads ORDER BY clicks DESC LIMIT 5");
  const topNews = await q<{ id: number; title_ar: string; views: number }>("SELECT id,title_ar,views FROM news ORDER BY views DESC LIMIT 5");
  const expiring = await q<{ id: number; title_ar: string; ends_at: string }>("SELECT id,title_ar,ends_at FROM ads WHERE status='active' AND ends_at BETWEEN NOW() AND NOW() + INTERVAL 7 DAY ORDER BY ends_at");
  const recent = await q<{ user_name: string; action: string; entity: string; label: string; created_at: string }>("SELECT user_name,action,entity,label,created_at FROM activity ORDER BY id DESC LIMIT 8");
  const ico = ["mic", "calendar", "news", "eye", "eye", "megaphone", "trending", "cash", "ticket", "clock", "inbox", "file", "users"];
  const stats: [string, number, string, string][] = [
    ["فعاليات منشورة", evPub, "/admin/events", "bg-pink"], ["فعاليات قادمة", evUp, "/admin/events", "bg-turq text-ink"],
    ["أخبار منشورة", nwPub, "/admin/news", "bg-lemon text-ink"], ["مشاهدات الأخبار", views, "/admin/news", "bg-white/10"], ["مشاهدات الفعاليات", evViews, "/admin/events", "bg-white/10"],
    ["إعلانات شغالة", adAct, "/admin/ads", "bg-pink"], ["نقرات الإعلانات", clicks, "/admin/ads", "bg-turq text-ink"],
    ["إيرادات التذاكر (ج.م)", Math.round(Number(sales?.rev ?? 0)), "/admin/orders", "bg-pink"], ["تذاكر مباعة", Number(sales?.qty ?? 0), "/admin/orders", "bg-turq text-ink"], ["حجوزات معلّقة", pend, "/admin/orders", "bg-lemon text-ink"],
    ["طلبات معلنين جديدة", leadsNew, "/admin/leads", "bg-lemon text-ink"], ["مسودات", evDraft + nwDraft, "/admin/news", "bg-white/10"], ["عملاء مسجّلين", custs, "/admin/customers", "bg-turq text-ink"],
  ];
  return (
    <>
      <PageHead title={`أهلاً ${user.name} 👋`}>
        {["events", "news", "ads"].map((k) => <Link key={k} href={`/admin/${k}/new`} className="rounded-full border border-white/20 px-4 py-2 text-sm font-black hover:border-lemon">+ {resources[k].singular}</Link>)}
      </PageHead>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6">
        {stats.map(([l, n, href, cls], i) => <Link key={l} href={href} className={`${cls} group relative overflow-hidden rounded-2xl p-5 transition hover:-translate-y-1 hover:shadow-xl`}><Icon n={ico[i]} className="absolute -bottom-2 -end-2 h-16 w-16 opacity-15 transition group-hover:scale-110" /><p className="text-3xl font-black">{n.toLocaleString("en-US")}</p><p className="text-sm font-bold opacity-80">{l}</p></Link>)}
      </div>
      {expiring.length > 0 && (
        <div className="mt-8 rounded-2xl border border-lemon/40 bg-lemon/10 p-5">
          <p className="mb-2 font-black text-lemon">⏰ إعلانات هتنتهي خلال أسبوع</p>
          {expiring.map((a) => <Link key={a.id} href={`/admin/ads/${a.id}`} className="block text-sm hover:underline">{a.title_ar} — {when(a.ends_at)}</Link>)}
        </div>
      )}
      <div className="mt-8 grid gap-6 lg:grid-cols-2 2xl:grid-cols-3">
        <Panel title="أكتر إعلانات نقراً">
          {topAds.map((a) => <Row key={a.id} href={`/admin/ads/${a.id}`} left={`${a.title_ar}${a.advertiser ? ` · ${a.advertiser}` : ""}`} right={`${a.clicks} نقرة`} />)}
        </Panel>
        <Panel title="أكتر فعاليات مشاهدة">
          {topEv.map((e) => <Row key={e.id} href={`/admin/events/${e.id}`} left={e.title_ar || e.title_en} right={`${e.views} مشاهدة · ${e.book_views} حجز`} />)}
        </Panel>
        <Panel title="أكتر أخبار مشاهدة">
          {topNews.map((n) => <Row key={n.id} href={`/admin/news/${n.id}`} left={n.title_ar} right={`${n.views} مشاهدة`} />)}
        </Panel>
      </div>
      <h2 className="mb-3 mt-10 text-xl font-black">آخر النشاط</h2>
      <div className="overflow-x-auto rounded-2xl border border-white/10"><table className="w-full">
        <thead><tr><th className={th}>المستخدم</th><th className={th}>العملية</th><th className={th}>العنصر</th><th className={th}>الوقت</th></tr></thead>
        <tbody>{recent.map((r, i) => <tr key={i} className="border-t border-white/10"><td className={td}>{r.user_name}</td><td className={td}>{act[r.action] ?? r.action}</td><td className={td}>{resources[r.entity]?.singular ?? r.entity} {r.label && `· ${r.label}`}</td><td className={td}>{when(r.created_at)}</td></tr>)}</tbody>
      </table></div>
      <p className="hidden"><Badge v="new" /></p>
    </>
  );
}
function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="rounded-2xl border border-white/10 p-5"><h2 className="mb-3 font-black">{title}</h2><div className="space-y-1">{children}</div></div>;
}
function Row({ href, left, right }: { href: string; left: string; right: string }) {
  return <Link href={href} className="flex justify-between gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5"><span className="truncate">{left}</span><span className="shrink-0 text-white/50">{right}</span></Link>;
}
