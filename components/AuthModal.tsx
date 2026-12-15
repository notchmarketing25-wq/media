"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AuthForm, GoogleButton } from "./CustomerForms";
import { Icon } from "./Icon";

export type AuthProps = { t: Record<string, string>; errors: Record<string, string>; captcha: string | null; google: boolean; canReset: boolean };
export function AuthModal({ open, onClose, locale, next, auth }: { open: boolean; onClose: () => void; locale: string; next: string; auth: AuthProps }) {
  const [tab, setTab] = useState<"login" | "register">("login");
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", k);
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  const { t } = auth;
  return createPortal(
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true">
      <div className="pop max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-ink p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h2 className="font-display text-2xl font-black">{t.loginToBook}</h2><p className="mt-1 text-sm text-white/60">{t.loginToBookHint}</p></div>
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Icon n="x" className="h-4 w-4" /></button>
        </div>
        <div className="mb-5 grid grid-cols-2 rounded-full bg-white/5 p-1 text-sm font-black">
          {(["login", "register"] as const).map((m) => <button key={m} type="button" onClick={() => setTab(m)} className={`rounded-full py-2 transition ${tab === m ? "bg-pink" : "text-white/60"}`}>{t[m]}</button>)}
        </div>
        {auth.google && <><GoogleButton locale={locale} next={next} label={t.google} /><p className="my-3 text-center text-xs font-bold uppercase text-white/40">{t.or}</p></>}
        <AuthForm key={tab} mode={tab} locale={locale} next={next} t={t} errors={auth.errors} captcha={auth.captcha} canReset={auth.canReset} />
      </div>
    </div>,
    document.body,
  );
}
