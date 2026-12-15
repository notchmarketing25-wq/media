import { getUser } from "@/lib/auth";
import { db } from "@/lib/db";
import type { RowDataPacket } from "mysql2/promise";

export const dynamic = "force-dynamic";

// نسخة احتياطية كاملة (SQL) للمدير فقط. ?media=0 بيستبعد جدول الصور (الملفات الكبيرة)
export async function GET(req: Request) {
  const u = await getUser();
  if (!u || u.role !== "admin") return new Response("Forbidden", { status: 403 });
  const withMedia = new URL(req.url).searchParams.get("media") !== "0";
  const pool = await db();
  const conn = await pool.getConnection();
  const enc = new TextEncoder();
  const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  const stream = new ReadableStream({
    async start(ctl) {
      const w = (s: string) => ctl.enqueue(enc.encode(s));
      try {
        const [dbn] = await conn.query<RowDataPacket[]>("SELECT DATABASE() d");
        w(`-- NOTCH Media backup ${new Date().toISOString()} (db: ${dbn[0].d})\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS=0;\nSET SQL_MODE='NO_AUTO_VALUE_ON_ZERO';\n\n`);
        const [tabs] = await conn.query<RowDataPacket[]>("SHOW FULL TABLES WHERE Table_type='BASE TABLE'");
        for (const t of tabs) {
          const name = String(Object.values(t)[0]);
          const [[cr]] = (await conn.query<RowDataPacket[]>(`SHOW CREATE TABLE \`${name}\``)) as unknown as [RowDataPacket[]];
          w(`DROP TABLE IF EXISTS \`${name}\`;\n${cr["Create Table"]};\n`);
          if (name === "media" && !withMedia) { w("-- media data skipped\n\n"); continue; }
          const size = name === "media" ? 10 : 300;
          for (let off = 0; ; off += size) {
            const [rows] = (await conn.query({ sql: `SELECT * FROM \`${name}\` LIMIT ${size} OFFSET ${off}`, dateStrings: true })) as unknown as [RowDataPacket[]];
            if (!rows.length) break;
            const cols = Object.keys(rows[0]).map((c) => `\`${c}\``).join(",");
            const vals = rows.map((r) => `(${Object.values(r).map((v) => (v === null ? "NULL" : Buffer.isBuffer(v) ? `X'${v.toString("hex")}'` : conn.escape(v))).join(",")})`).join(",\n");
            w(`INSERT INTO \`${name}\` (${cols}) VALUES\n${vals};\n`);
            if (rows.length < size) break;
          }
          w("\n");
        }
        w("SET FOREIGN_KEY_CHECKS=1;\n-- end\n");
        ctl.close();
      } catch (e) { ctl.error(e); } finally { conn.release(); }
    },
  });
  return new Response(stream, { headers: { "Content-Type": "application/sql; charset=utf-8", "Content-Disposition": `attachment; filename="notch-backup-${stamp}${withMedia ? "" : "-nomedia"}.sql"`, "Cache-Control": "no-store" } });
}
