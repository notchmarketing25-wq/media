"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export type NavGroup = { title: string; items: { href: string; label: string; icon: string; n?: number }[] };
export function AdminNav({ groups, user, logoutAction }: { groups: NavGroup[]; user: { name: string; role: string }; logoutAction: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path === h || path.startsWith(h + "/"));
  const total = groups.flatMap((g) => g.items).reduce((a, i) => a + (i.n ?? 0), 0);
  return (
    <>
      {/* شريط علوي للموبايل */}
      <div className="sticky top-0 z-40 flex items-center gap-3 border-b border-white/10 bg-ink/90 px-4 py-3 backdrop-blur lg:hidden">
        <button type="button" onClick={() => setOpen(true)} aria-label="القائمة" className="relative grid h-10 w-10 place-items-center rounded-xl bg-white/10"><Icon n="menu" />{total > 0 && <span className="absolute -end-1 -top-1 h-3 w-3 rounded-full bg-pink" />}</button>
        <span className="font-black">لوحة التحكم</span>
      </div>
      {open && <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 start-0 z-50 flex w-72 flex-col border-e border-white/10 bg-[#0b0d0c] transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:translate-x-0 ${open ? "translate-x-0" : "translate-x-full"}`}>
        <div className="flex items-center gap-3 border-b border-white/10 p-4">
          <img src="/brand/notch.png" alt="" className="h-9 w-auto" />
          <div className="leading-tight"><p className="text-sm font-black">NOTCH Media</p><p className="text-[11px] text-white/40">لوحة التحكم</p></div>
          <button type="button" onClick={() => setOpen(false)} className="ms-auto grid h-8 w-8 place-items-center rounded-lg bg-white/10 lg:hidden" aria-label="إغلاق"><Icon n="x" className="h-4 w-4" /></button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto p-3">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="mb-1 px-3 text-[11px] font-black uppercase tracking-wider text-white/30">{g.title}</p>
              {g.items.map((i) => (
                <Link key={i.href} href={i.href} className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition ${active(i.href) ? "bg-pink text-white shadow-lg shadow-pink/20" : "text-white/70 hover:bg-white/10 hover:text-white"}`}>
                  <Icon n={i.icon} className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{i.label}</span>
                  {!!i.n && <span className={`ms-auto rounded-full px-2 text-xs font-black ${active(i.href) ? "bg-white text-pink" : "bg-pink text-white"}`}>{i.n}</span>}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-lemon font-black text-ink">{user.name.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 leading-tight"><p className="truncate text-sm font-bold">{user.name}</p><p className="text-xs text-white/40">{user.role === "admin" ? "مدير" : "محرر"}</p></div>
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs font-bold">
            <a href="/" target="_blank" className="flex items-center gap-1 text-turq"><Icon n="external" className="h-3.5 w-3.5" />فتح الموقع</a>
            <form action={logoutAction} className="ms-auto"><button className="flex items-center gap-1 text-pink"><Icon n="logout" className="h-3.5 w-3.5" />خروج</button></form>
          </div>
        </div>
      </aside>
    </>
  );
}
