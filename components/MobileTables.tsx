"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// يحوّل جداول الأدمن لكروت على الموبايل: بنكتب اسم العمود على كل خلية (data-label) والـ CSS يعمل الباقي
export function MobileTables() {
  const path = usePathname();
  useEffect(() => {
    const run = () => document.querySelectorAll<HTMLTableElement>("main table, .admin-main table").forEach((tb) => {
      const heads = Array.from(tb.querySelectorAll("thead th")).map((h) => (h.textContent || "").trim());
      if (!heads.length) return;
      tb.classList.add("mtable");
      tb.querySelectorAll("tbody tr").forEach((tr) => Array.from(tr.children).forEach((td, i) => { if (!td.hasAttribute("data-label")) td.setAttribute("data-label", heads[i] || ""); }));
    });
    run();
    const mo = new MutationObserver(run);
    mo.observe(document.body, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [path]);
  return null;
}
