import mysql from "mysql2/promise";
import type { Pool, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { hashPassword } from "./password";

declare global { var __pool: Pool | undefined; var __ready: Promise<void> | undefined }

function createPool(): Pool {
  const url = process.env.DATABASE_URL;
  const base = { charset: "utf8mb4", dateStrings: true, connectionLimit: 8, waitForConnections: true, timezone: "Z" } as const;
  if (url) return mysql.createPool({ uri: url, ...base });
  return mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ...base,
  });
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(120) NOT NULL, email VARCHAR(190) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL, role ENUM('admin','editor') NOT NULL DEFAULT 'editor',
    active TINYINT(1) NOT NULL DEFAULT 1, last_login DATETIME NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY, name_ar VARCHAR(120) NOT NULL, name_en VARCHAR(120) NOT NULL,
    color ENUM('pink','lemon','turq') NOT NULL DEFAULT 'pink', sort_order INT NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS events (
    id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(160) NOT NULL UNIQUE,
    title_ar VARCHAR(255) NOT NULL, title_en VARCHAR(255) NOT NULL, desc_ar TEXT, desc_en TEXT,
    starts_at DATETIME NOT NULL, venue_ar VARCHAR(255), venue_en VARCHAR(255),
    category_id INT NULL, color ENUM('pink','lemon','turq') NOT NULL DEFAULT 'pink',
    image_url VARCHAR(500), ticket_url VARCHAR(500), featured TINYINT(1) NOT NULL DEFAULT 0,
    status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (status, starts_at))`,
  `CREATE TABLE IF NOT EXISTS news (
    id INT AUTO_INCREMENT PRIMARY KEY, slug VARCHAR(160) NOT NULL UNIQUE,
    title_ar VARCHAR(255) NOT NULL, title_en VARCHAR(255) NOT NULL, excerpt_ar VARCHAR(500), excerpt_en VARCHAR(500),
    body_ar MEDIUMTEXT, body_en MEDIUMTEXT, category_id INT NULL, color ENUM('pink','lemon','turq') NOT NULL DEFAULT 'pink',
    image_url VARCHAR(500), featured TINYINT(1) NOT NULL DEFAULT 0, views INT NOT NULL DEFAULT 0,
    status ENUM('draft','published','archived') NOT NULL DEFAULT 'draft',
    published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX (status, published_at))`,
  `CREATE TABLE IF NOT EXISTS ads (
    id INT AUTO_INCREMENT PRIMARY KEY, advertiser VARCHAR(190),
    title_ar VARCHAR(255) NOT NULL, title_en VARCHAR(255) NOT NULL, text_ar VARCHAR(500), text_en VARCHAR(500),
    link_url VARCHAR(500), color ENUM('pink','lemon','turq') NOT NULL DEFAULT 'lemon',
    placement ENUM('home','events','news') NOT NULL DEFAULT 'home', image_url VARCHAR(500),
    sort_order INT NOT NULL DEFAULT 0, starts_at DATETIME NULL, ends_at DATETIME NULL,
    status ENUM('active','paused') NOT NULL DEFAULT 'active', clicks INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS leads (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(160) NOT NULL, phone VARCHAR(60) NOT NULL, message TEXT,
    status ENUM('new','contacted','closed') NOT NULL DEFAULT 'new', created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS settings (k VARCHAR(80) PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS activity (
    id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NULL, user_name VARCHAR(120), action VARCHAR(40) NOT NULL,
    entity VARCHAR(40) NOT NULL, entity_id INT NULL, label VARCHAR(255), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (created_at))`,
];

async function init(pool: Pool) {
  for (const sql of SCHEMA) await pool.query(sql);
  const [[u]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) c FROM users");
  if (u.c === 0) {
    const dev = process.env.NODE_ENV !== "production";
    const email = process.env.ADMIN_EMAIL || (dev ? "admin@notch.local" : "");
    const pass = process.env.ADMIN_PASSWORD || (dev ? "admin12345" : "");
    if (email && pass) {
      await pool.query("INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,'admin')", ["Admin", email.toLowerCase(), await hashPassword(pass)]);
      console.log(`[setup] admin user created: ${email}`);
    } else console.warn("[setup] set ADMIN_EMAIL and ADMIN_PASSWORD to create the first admin");
    await seed(pool);
  }
}

async function seed(pool: Pool) {
  const [[c]] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) c FROM categories");
  if (c.c > 0) return;
  await pool.query("INSERT INTO categories (name_ar,name_en,color,sort_order) VALUES ('موسيقى','Music','pink',1),('كوميدي','Comedy','lemon',2),('ورش','Workshop','turq',3),('الشركة','Company','pink',4),('إعلانات','Advertising','turq',5)");
  await pool.query(`INSERT INTO events (slug,title_ar,title_en,desc_ar,desc_en,starts_at,venue_ar,venue_en,category_id,color,status,featured) VALUES
   ('night-live-cairo','ليلة لايف في القاهرة','Live Night Cairo','حفل موسيقي حي بأصوات جديدة.','A live concert with fresh voices.','2027-01-15 20:00:00','ساقية الصاوي، الزمالك','El Sawy Culturewheel, Zamalek',1,'pink','published',1),
   ('stand-up-night','ستاند أب نايت','Stand-Up Night','عرض كوميدي بنخبة من الكوميديانات.','A comedy show with top comedians.','2027-01-22 21:00:00','المسرح الصغير، وسط البلد','Small Theatre, Downtown',2,'lemon','published',0)`);
  await pool.query(`INSERT INTO news (slug,title_ar,title_en,excerpt_ar,excerpt_en,body_ar,body_en,category_id,color,status) VALUES
   ('notch-media-launch','انطلاق نوتش ميديا','Notch Media Launches','منصة جديدة تجمع الإعلانات والفعاليات والأخبار.','A new platform for ads, events and news.','تعلن نوتش ميديا عن إطلاق منصتها الجديدة.','Notch Media is launching its new platform.',4,'pink','published')`);
  await pool.query(`INSERT INTO ads (advertiser,title_ar,title_en,text_ar,text_en,link_url,color,placement,status) VALUES
   ('Notch Media','مساحتك هنا','Your ad here','وصّل علامتك لآلاف الزوار كل أسبوع.','Reach thousands of weekly visitors.','/advertise','lemon','home','active')`);
  await pool.query("INSERT IGNORE INTO settings (k,v) VALUES ('site_name','NOTCH Media'),('whatsapp',''),('email','')");
}

export async function db(): Promise<Pool> {
  if (!globalThis.__pool) globalThis.__pool = createPool();
  if (!globalThis.__ready) {
    const p = globalThis.__pool;
    globalThis.__ready = init(p).catch((e) => { console.error('[db] init failed:', e?.code, e?.message); globalThis.__ready = undefined; throw e; });
  }
  await globalThis.__ready;
  return globalThis.__pool;
}

export async function q<T = RowDataPacket>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await (await db()).query<RowDataPacket[]>(sql, params);
  return rows as T[];
}
export async function one<T = RowDataPacket>(sql: string, params: unknown[] = []): Promise<T | undefined> {
  return (await q<T>(sql, params))[0];
}
export async function run(sql: string, params: unknown[] = []): Promise<ResultSetHeader> {
  const [r] = await (await db()).query<ResultSetHeader>(sql, params);
  return r;
}
