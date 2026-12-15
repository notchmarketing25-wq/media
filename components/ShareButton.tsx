"use client";
import { useState } from "react";

export function ShareButton({ title, label, done }: { title: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button type="button" className="rounded-full border border-white/25 px-4 py-2 text-sm font-bold hover:border-lemon" onClick={async () => {
      const url = location.href;
      if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { /* cancelled */ } }
      await navigator.clipboard.writeText(url); setOk(true); setTimeout(() => setOk(false), 2000);
    }}>{ok ? done : `↗ ${label}`}</button>
  );
}
