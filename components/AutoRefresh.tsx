"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function AutoRefresh({ everyMs = 6000, times = 20 }: { everyMs?: number; times?: number }) {
  const r = useRouter();
  useEffect(() => { let n = 0; const id = setInterval(() => { if (++n > times) clearInterval(id); else r.refresh(); }, everyMs); return () => clearInterval(id); }, [r, everyMs, times]);
  return null;
}
