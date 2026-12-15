"use client";
import { useState, type ReactNode } from "react";

export type Tab = { id: string; label: string; icon: string; on?: boolean; node: ReactNode };
// كل التبويبات متحملة في نفس الفورم (hidden) فالحفظ بيشمل الكل
export function SettingsTabs({ tabs, initial }: { tabs: Tab[]; initial?: string }) {
  const [cur, setCur] = useState(tabs.some((t) => t.id === initial) ? initial! : tabs[0].id);
  return (
    <div className="max-w-3xl">
      <div className="mb-5 flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-white/[.03] p-2" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={cur === t.id} onClick={() => setCur(t.id)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-black transition ${cur === t.id ? "bg-pink text-white shadow-lg" : "text-white/60 hover:bg-white/10"}`}>
            <span>{t.icon}</span>{t.label}
            {t.on !== undefined && <span className={`h-2 w-2 rounded-full ${t.on ? "bg-turq" : "bg-white/25"}`} />}
          </button>
        ))}
      </div>
      {tabs.map((t) => <div key={t.id} hidden={cur !== t.id} className="space-y-6">{t.node}</div>)}
    </div>
  );
}
