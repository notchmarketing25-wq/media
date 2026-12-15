"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

export type AccTab = { id: string; label: string; icon: string; count?: number; node: ReactNode };
export function AccountTabs({ tabs, initial }: { tabs: AccTab[]; initial?: string }) {
  const [cur, setCur] = useState(tabs.some((t) => t.id === initial) ? initial! : tabs[0].id);
  // رابط بـ #nfc أو #wallet يفتح التاب المناسب
  useEffect(() => { const h = window.location.hash.slice(1); if (tabs.some((t) => t.id === h)) setCur(h); }, [tabs]);
  const go = (id: string) => { setCur(id); history.replaceState(null, "", `#${id}`); };
  return (
    <div className="mt-8">
      <div className="sticky top-16 z-30 -mx-5 overflow-x-auto bg-ink/85 px-5 py-2 backdrop-blur md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-0" role="tablist">
        <div className="flex min-w-max gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-1.5">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={cur === t.id} onClick={() => go(t.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-black transition ${cur === t.id ? "bg-pink text-white shadow-lg shadow-pink/20" : "text-white/60 hover:bg-white/10 hover:text-white"}`}>
              <Icon n={t.icon} className="h-4 w-4" />{t.label}
              {!!t.count && <span className={`rounded-full px-1.5 text-[11px] ${cur === t.id ? "bg-white text-pink" : "bg-white/15"}`}>{t.count}</span>}
            </button>
          ))}
        </div>
      </div>
      {tabs.map((t) => <div key={t.id} role="tabpanel" hidden={cur !== t.id} className="pt-6">{cur === t.id && <div className="pop">{t.node}</div>}</div>)}
    </div>
  );
}
