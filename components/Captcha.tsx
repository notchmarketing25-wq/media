"use client";
import { useEffect, useRef } from "react";

type GR = { render?: (el: HTMLElement, o: object) => number; reset?: (id?: number) => void; ready?: (cb: () => void) => void; execute?: (k: string, o: { action: string }) => Promise<string> };
declare global { interface Window { grecaptcha?: GR; __rcReady?: () => void } }

// siteKey بصيغة "v2:KEY" أو "v3:KEY". التوكن بيتبعت في الفورم باسم g-recaptcha-response
export function Captcha({ siteKey, resetKey }: { siteKey: string; resetKey?: unknown }) {
  const [ver, key] = siteKey.includes(":") ? (siteKey.split(/:(.*)/s) as [string, string]) : ["v2", siteKey];
  return ver === "v3" ? <CaptchaV3 siteKey={key} resetKey={resetKey} /> : <CaptchaV2 siteKey={key} resetKey={resetKey} />;
}

function loadScript(src: string, id: string) {
  if (document.getElementById(id)) return;
  const s = document.createElement("script"); s.id = id; s.async = true; s.src = src; document.head.appendChild(s);
}

function CaptchaV2({ siteKey, resetKey }: { siteKey: string; resetKey?: unknown }) {
  const box = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  useEffect(() => {
    const mount = () => { if (box.current && id.current === null && window.grecaptcha?.render) id.current = window.grecaptcha.render(box.current, { sitekey: siteKey, theme: "dark" }); };
    if (window.grecaptcha?.render) mount();
    else { window.__rcReady = mount; loadScript("https://www.google.com/recaptcha/api.js?onload=__rcReady&render=explicit", "rc-script"); }
  }, [siteKey]);
  useEffect(() => { if (resetKey && id.current !== null) window.grecaptcha?.reset?.(id.current); }, [resetKey]);
  return <div ref={box} className="min-h-[78px]" />;
}

// v3 غير مرئي: بنجيب توكن أول ما الفورم تظهر وبنجدده كل 90 ثانية (التوكن بيعيش دقيقتين)
function CaptchaV3({ siteKey, resetKey }: { siteKey: string; resetKey?: unknown }) {
  const input = useRef<HTMLInputElement>(null);
  const run = useRef<() => void>(() => {});
  useEffect(() => {
    const go = () => window.grecaptcha?.ready?.(() => { window.grecaptcha?.execute?.(siteKey, { action: "submit" }).then((t) => { if (input.current) input.current.value = t; }).catch(() => {}); });
    run.current = go;
    if (window.grecaptcha?.execute) go(); else { loadScript(`https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`, "rc3-script"); document.getElementById("rc3-script")?.addEventListener("load", go); }
    const iv = setInterval(go, 90000);
    return () => clearInterval(iv);
  }, [siteKey]);
  useEffect(() => { if (resetKey) run.current(); }, [resetKey]);
  return <input ref={input} type="hidden" name="g-recaptcha-response" defaultValue="" />;
}
