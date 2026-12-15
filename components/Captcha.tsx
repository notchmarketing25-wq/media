"use client";
import { useEffect, useRef } from "react";

declare global { interface Window { grecaptcha?: { render: (el: HTMLElement, o: object) => number; reset: (id?: number) => void }; __rcReady?: () => void } }
// reCAPTCHA v2 (Checkbox). التوكن بيتبعت تلقائياً في الفورم باسم g-recaptcha-response
export function Captcha({ siteKey, resetKey }: { siteKey: string; resetKey?: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  useEffect(() => {
    const mount = () => { if (box.current && id.current === null && window.grecaptcha?.render) id.current = window.grecaptcha.render(box.current, { sitekey: siteKey, theme: "dark" }); };
    if (window.grecaptcha?.render) mount();
    else {
      window.__rcReady = mount;
      if (!document.getElementById("rc-script")) {
        const s = document.createElement("script"); s.id = "rc-script"; s.async = true; s.src = "https://www.google.com/recaptcha/api.js?onload=__rcReady&render=explicit"; document.head.appendChild(s);
      }
    }
  }, [siteKey]);
  useEffect(() => { if (resetKey && id.current !== null) window.grecaptcha?.reset(id.current); }, [resetKey]);
  return <div ref={box} className="min-h-[78px]" />;
}
