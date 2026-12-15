"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Icon } from "./Icon";

// بيبدّل اللغة ويفضل في نفس الصفحة (نفس المسار والـ query)
export function LangSwitch({ l, label, className = "" }: { l: "ar" | "en"; label: string; className?: string }) {
  const path = usePathname() || `/${l}`, qs = useSearchParams().toString();
  const other = l === "ar" ? "en" : "ar";
  const seg = path.split("/");
  seg[1] = other;
  return <Link href={`${seg.join("/") || `/${other}`}${qs ? `?${qs}` : ""}`} className={`inline-flex shrink-0 items-center gap-1.5 text-xs font-bold text-turq transition hover:text-lemon sm:text-sm ${className}`}><Icon n="globe" className="h-4 w-4" />{label}</Link>;
}
