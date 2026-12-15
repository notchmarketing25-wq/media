import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "../actions";
import { resources } from "@/lib/resources";
import { one } from "@/lib/db";
import { Logo } from "@/components/Logo";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const pendingOrders = (await one<{ c: number }>("SELECT COUNT(*) c FROM orders WHERE status='pending' AND hold_expires_at>NOW()"))?.c ?? 0;
  const newLeads = (await one<{ c: number }>("SELECT COUNT(*) c FROM leads WHERE status='new'"))?.c ?? 0;
  const items: [string, string, string, number?][] = [
    ["/admin", "الرئيسية", "📊"],
    ...Object.values(resources).map((r): [string, string, string] => [`/admin/${r.key}`, r.label, r.icon]),
    ["/admin/orders", "الحجوزات", "🎟️", pendingOrders],
    ["/admin/customers", "العملاء", "👤"],
    ["/admin/boxoffice", "شباك البيع (Box Office)", "💵"],
    ["/admin/checkin", "تسجيل دخول الحضور", "✅"],
    ["/admin/media", "مكتبة الصور", "🖼️"],
    ["/admin/leads", "طلبات المعلنين", "📩", newLeads],
    ["/admin/activity", "سجل النشاط", "🕘"],
    ...(user.role === "admin" ? ([["/admin/users", "المستخدمون", "👥"], ["/admin/settings", "الإعدادات", "⚙️"]] as [string, string, string][]) : []),
    ["/admin/account", "حسابي", "🔑"],
  ];
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-white/10 bg-white/[0.02] p-4 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto md:border-b-0 md:border-e">
        <Link href="/admin" className="mb-4 flex items-center gap-3"><Logo className="h-12" label="#EE1F6F" /><span className="text-sm font-black">لوحة التحكم</span></Link>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {items.map(([href, label, icon, n]) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold hover:bg-white/10">
              <span>{icon}</span>{label}{!!n && <span className="ms-auto rounded-full bg-pink px-2 text-xs">{n}</span>}
            </Link>
          ))}
        </nav>
        <div className="mt-4 hidden border-t border-white/10 pt-4 text-xs text-white/50 md:block">
          <p className="font-bold text-white">{user.name}</p>
          <p>{user.role === "admin" ? "مدير" : "محرر"}</p>
          <div className="mt-3 flex gap-4">
            <a href="/" target="_blank" className="text-turq">فتح الموقع ↗</a>
            <form action={logout}><button className="text-pink">خروج</button></form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-10">{children}</main>
    </div>
  );
}
