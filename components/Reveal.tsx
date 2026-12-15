"use client";
import { useEffect, useRef, useState } from "react";

// ظهور تدريجي عند التمرير (Fade + Slide). delay بالمللي ثانية للتتابع.
export function Reveal({ children, delay = 0, className = "", as: Tag = "div" }: { children: React.ReactNode; delay?: number; className?: string; as?: "div" | "section" | "li" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const T = Tag as "div";
  return <T ref={ref} className={`rv ${on ? "in" : ""} ${className}`} style={{ transitionDelay: on ? `${delay}ms` : "0ms" }}>{children}</T>;
}
