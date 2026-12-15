"use client";
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ background: "#0D0F0E", color: "#fff", fontFamily: "sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", textAlign: "center" }}>
        <div>
          <h1 style={{ color: "#EE1F6F" }}>NOTCH Media</h1>
          <p>حصلت مشكلة مؤقتة. جرّب تاني بعد شوية.</p>
          <p style={{ opacity: 0.5, fontSize: 12 }}>للمسؤول: افتح /api/health{error?.digest ? ` — Digest: ${error.digest}` : ""}</p>
        </div>
      </body>
    </html>
  );
}
