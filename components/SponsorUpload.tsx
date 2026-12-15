"use client";
import { useState } from "react";
import { prepare } from "./MediaUI";

export function SponsorUpload({ token, kind, label, done }: { token: string; kind: "logo" | "asset"; label: string; done: string }) {
  const [state, setState] = useState<"idle" | "busy" | "ok" | string>("idle");
  return (
    <label className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-white/25 p-5 text-sm font-bold hover:border-lemon">
      {state === "busy" ? "…" : state === "ok" ? done : label}
      <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        setState("busy");
        const fd = new FormData(); fd.append("file", await prepare(f)); fd.append("kind", kind);
        const r = await fetch(`/api/sponsor/${token}/upload`, { method: "POST", body: fd });
        const j = await r.json().catch(() => ({}));
        setState(r.ok ? "ok" : j.error ?? "Error"); if (r.ok) setTimeout(() => location.reload(), 800);
      }} />
      {state !== "idle" && state !== "busy" && state !== "ok" && <span className="ms-3 text-pink">{state}</span>}
    </label>
  );
}
