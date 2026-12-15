import { NextResponse } from "next/server";
import mysql from "mysql2/promise";

export const dynamic = "force-dynamic";

// فحص الإعدادات والاتصال بقاعدة البيانات.  افتح:  /api/health
// للتفاصيل الكاملة: /api/health?k=<أول 8 حروف من SESSION_SECRET>
export async function GET(req: Request) {
  const env = process.env;
  const key = new URL(req.url).searchParams.get("k");
  const detail = !!env.SESSION_SECRET && key === env.SESSION_SECRET.slice(0, 8);
  const placeholder = (v?: string) => !v || v === "CHANGE_ME";
  const checks: Record<string, unknown> = {
    DB_NAME: !placeholder(env.DB_NAME), DB_USER: !placeholder(env.DB_USER), DB_PASSWORD: !placeholder(env.DB_PASSWORD),
    DATABASE_URL: !!env.DATABASE_URL, SESSION_SECRET: !!env.SESSION_SECRET, ADMIN_EMAIL: !!env.ADMIN_EMAIL, ADMIN_PASSWORD: !!env.ADMIN_PASSWORD,
    NODE_ENV: env.NODE_ENV,
  };
  let db: unknown = "skipped";
  try {
    const c = env.DATABASE_URL
      ? await mysql.createConnection({ uri: env.DATABASE_URL, connectTimeout: 8000 })
      : await mysql.createConnection({ host: env.DB_HOST || "localhost", port: Number(env.DB_PORT || 3306), user: env.DB_USER, password: env.DB_PASSWORD, database: env.DB_NAME, connectTimeout: 8000 });
    const [t] = await c.query("SHOW TABLES");
    await c.end();
    db = { ok: true, tables: (t as unknown[]).length };
  } catch (e) {
    const err = e as { code?: string; message?: string };
    db = { ok: false, code: err.code ?? "UNKNOWN", ...(detail ? { message: err.message } : {}),
      hint: hints[err.code ?? ""] ?? "افتح /api/health?k=أول-8-حروف-من-SESSION_SECRET لتفاصيل أكتر" };
  }
  return NextResponse.json({ checks, db });
}

const hints: Record<string, string> = {
  ER_ACCESS_DENIED_ERROR: "اليوزر أو الباسورد غلط، أو اليوزر مش مربوط بالقاعدة",
  ER_BAD_DB_ERROR: "اسم القاعدة DB_NAME غلط",
  ECONNREFUSED: "DB_HOST/DB_PORT غلط. جرّب DB_HOST=127.0.0.1",
  ENOTFOUND: "DB_HOST غلط (الاسم مش موجود)",
  ETIMEDOUT: "السيرفر مش بيرد. تأكد من الـ Host (ممكن يكون Remote MySQL محتاج تفعيل)",
  ER_NOT_SUPPORTED_AUTH_MODE: "نوع تشفير الباسورد غير مدعوم",
};
