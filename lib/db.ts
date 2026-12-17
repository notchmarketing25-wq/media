import mysql from "mysql2/promise";
import type { Pool, RowDataPacket, ResultSetHeader } from "mysql2/promise";
import { hashPassword } from "./password";

declare global { var __pool: Pool | undefined; var __ready: Promise<void> | undefined }

// توقيت الموقع (افتراضي القاهرة). التواريخ في اللوحة بتتكتب بتوقيت الموقع، فلازم MySQL يقارن بنفس التوقيت.
function tzOffset(): string {
  try {
    const tz = process.env.APP_TZ || "Africa/Cairo";
    const part = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(new Date()).find((x) => x.type === "timeZoneName")?.value || "GMT+02:00";
    const m = part.match(/GMT([+-]\d{2}):?(\d{2})?/);
    return m ? `${m[1]}:${m[2] || "00"}` : "+02:00";
  } catch { return "+02:00"; }
}

function createPool(): Pool {
  const pool = makePool();
  pool.pool.on("connection", (c: { query: (q: string) => void }) => c.query(`SET time_zone='${tzOffset()}'`));
  return pool;
}
function makePool(): Pool {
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
  `CREATE TABLE IF NOT EXISTS media (
    id INT AUTO_INCREMENT PRIMARY KEY, filename VARCHAR(255) NOT NULL, mime VARCHAR(80) NOT NULL, size INT NOT NULL,
    alt VARCHAR(255), data MEDIUMBLOB NOT NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS ticket_tiers (
    id INT AUTO_INCREMENT PRIMARY KEY, event_id INT NOT NULL, name_en VARCHAR(160) NOT NULL, name_ar VARCHAR(160),
    desc_en VARCHAR(400), desc_ar VARCHAR(400), price DECIMAL(10,2) NOT NULL DEFAULT 0, quantity INT NOT NULL DEFAULT 0,
    max_per_order INT NOT NULL DEFAULT 10, color VARCHAR(9) NOT NULL DEFAULT '#1D6CFF', sort_order INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1, INDEX (event_id))`,
  `CREATE TABLE IF NOT EXISTS orders (
    id INT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(16) NOT NULL UNIQUE, event_id INT NOT NULL,
    name VARCHAR(160) NOT NULL, email VARCHAR(190) NOT NULL, phone VARCHAR(60) NOT NULL, payment_method VARCHAR(40),
    status ENUM('pending','paid','cancelled','expired','refunded') NOT NULL DEFAULT 'pending',
    qty INT NOT NULL DEFAULT 0, subtotal DECIMAL(10,2) NOT NULL DEFAULT 0, fee DECIMAL(10,2) NOT NULL DEFAULT 0, total DECIMAL(10,2) NOT NULL DEFAULT 0,
    locale VARCHAR(2) NOT NULL DEFAULT 'en', note TEXT, hold_expires_at DATETIME NULL, paid_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (event_id, status), INDEX (status, hold_expires_at), INDEX (email))`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, tier_id INT NOT NULL, tier_name VARCHAR(160) NOT NULL,
    qty INT NOT NULL, unit_price DECIMAL(10,2) NOT NULL, INDEX (order_id), INDEX (tier_id))`,
  `CREATE TABLE IF NOT EXISTS payment_events (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NULL, gateway VARCHAR(30) NOT NULL, verified TINYINT(1) NOT NULL DEFAULT 0,
    raw MEDIUMTEXT, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS customers (
    id INT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(160) NOT NULL, email VARCHAR(190) NOT NULL UNIQUE, phone VARCHAR(60) NOT NULL,
    password_hash VARCHAR(255) NOT NULL, balance DECIMAL(10,2) NOT NULL DEFAULT 0, points INT NOT NULL DEFAULT 0,
    active TINYINT(1) NOT NULL DEFAULT 1, last_login DATETIME NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (phone))`,
  `CREATE TABLE IF NOT EXISTS wallet_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY, customer_id INT NOT NULL, type ENUM('topup','purchase','refund','adjust') NOT NULL,
    amount DECIMAL(10,2) NOT NULL, order_id INT NULL, note VARCHAR(255), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (customer_id))`,
  `CREATE TABLE IF NOT EXISTS loyalty_ledger (
    id INT AUTO_INCREMENT PRIMARY KEY, customer_id INT NOT NULL, points INT NOT NULL, reason VARCHAR(60) NOT NULL, order_id INT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (customer_id))`,
  `CREATE TABLE IF NOT EXISTS ticket_transfers (
    id INT AUTO_INCREMENT PRIMARY KEY, ticket_id INT NOT NULL, new_ticket_id INT NOT NULL, from_customer INT NOT NULL, to_customer INT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (ticket_id))`,
  `CREATE TABLE IF NOT EXISTS sponsor_packages (
    id INT AUTO_INCREMENT PRIMARY KEY, name_en VARCHAR(120) NOT NULL, name_ar VARCHAR(120), price_monthly DECIMAL(10,2) NOT NULL DEFAULT 0,
    price_yearly DECIMAL(10,2) NOT NULL DEFAULT 0, benefits_en TEXT, benefits_ar TEXT, sort_order INT NOT NULL DEFAULT 0, active TINYINT(1) NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS sponsors (
    id INT AUTO_INCREMENT PRIMARY KEY, company VARCHAR(190) NOT NULL, contact_name VARCHAR(160), phone VARCHAR(60), email VARCHAR(190),
    package_id INT NULL, billing ENUM('monthly','yearly') NOT NULL DEFAULT 'monthly', status ENUM('lead','active','ended') NOT NULL DEFAULT 'lead',
    starts_at DATETIME NULL, ends_at DATETIME NULL, logo_url VARCHAR(500), assets TEXT, notes TEXT, access_token VARCHAR(40) NULL UNIQUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS tickets (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, tier_id INT NOT NULL, code VARCHAR(16) NOT NULL UNIQUE,
    tier_name VARCHAR(160) NOT NULL, holder_name VARCHAR(160), voided TINYINT(1) NOT NULL DEFAULT 0,
    checked_in_at DATETIME NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (order_id))`,
  `CREATE TABLE IF NOT EXISTS topups (
    id INT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(20) NOT NULL UNIQUE, customer_id INT NOT NULL, amount DECIMAL(10,2) NOT NULL,
    status ENUM('pending','paid','failed') NOT NULL DEFAULT 'pending', gateway_ref VARCHAR(120) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, paid_at DATETIME NULL, INDEX (customer_id))`,
  `CREATE TABLE IF NOT EXISTS auth_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY, customer_id INT NOT NULL, kind ENUM('verify','reset') NOT NULL, token_hash CHAR(64) NOT NULL,
    expires_at DATETIME NOT NULL, used_at DATETIME NULL, created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (token_hash), INDEX (customer_id))`,
  `CREATE TABLE IF NOT EXISTS mail_log (
    id INT AUTO_INCREMENT PRIMARY KEY, channel VARCHAR(20) NOT NULL, recipient VARCHAR(190) NOT NULL, subject VARCHAR(255),
    ok TINYINT(1) NOT NULL DEFAULT 0, error VARCHAR(500), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, INDEX (created_at))`,
  `CREATE TABLE IF NOT EXISTS organizers (
    id INT AUTO_INCREMENT PRIMARY KEY, name_en VARCHAR(160) NOT NULL, name_ar VARCHAR(160) NULL, logo_url VARCHAR(500) NULL, website VARCHAR(500) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
  `CREATE TABLE IF NOT EXISTS package_features (
    id INT AUTO_INCREMENT PRIMARY KEY, package_id INT NOT NULL, title_en VARCHAR(200) NOT NULL, title_ar VARCHAR(200) NULL, duration_en VARCHAR(120) NULL, duration_ar VARCHAR(120) NULL,
    desc_en TEXT NULL, desc_ar TEXT NULL, image_url VARCHAR(500) NULL, sort_order INT NOT NULL DEFAULT 0, INDEX (package_id))`,
  `CREATE TABLE IF NOT EXISTS seats (
    id INT AUTO_INCREMENT PRIMARY KEY, event_id INT NOT NULL, tier_id INT NOT NULL, label VARCHAR(12) NOT NULL, row_no INT NOT NULL, col_no INT NOT NULL,
    blocked TINYINT(1) NOT NULL DEFAULT 0, UNIQUE KEY uq_seat (tier_id,row_no,col_no), INDEX (event_id))`,
  `CREATE TABLE IF NOT EXISTS order_seats (
    id INT AUTO_INCREMENT PRIMARY KEY, order_id INT NOT NULL, seat_id INT NOT NULL, INDEX (order_id), INDEX (seat_id))`,
  `CREATE TABLE IF NOT EXISTS activity (
    id INT AUTO_INCREMENT PRIMARY KEY, user_id INT NULL, user_name VARCHAR(120), action VARCHAR(40) NOT NULL,
    entity VARCHAR(40) NOT NULL, entity_id INT NULL, label VARCHAR(255), created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX (created_at))`,
];

async function addCol(pool: Pool, table: string, col: string, ddl: string) {
  const [r] = await pool.query<RowDataPacket[]>("SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?", [table, col]);
  if (!r.length) await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`${col}\` ${ddl}`);
}
async function addUnique(pool: Pool, table: string, name: string, col: string) {
  const [r] = await pool.query<RowDataPacket[]>("SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND INDEX_NAME=?", [table, name]);
  if (!r.length) await pool.query(`ALTER TABLE \`${table}\` ADD UNIQUE KEY \`${name}\` (\`${col}\`)`);
}
async function makeNullable(pool: Pool, table: string, col: string, type: string) {
  const [r] = await pool.query<RowDataPacket[]>("SELECT IS_NULLABLE n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME=? AND COLUMN_NAME=?", [table, col]);
  if (r[0]?.n === "NO") await pool.query(`ALTER TABLE \`${table}\` MODIFY \`${col}\` ${type} NULL`);
}
async function migrate(pool: Pool) {
  // الإنجليزي هو الأساسي والعربي اختياري
  for (const [t, c] of [["events", "title_ar"], ["news", "title_ar"], ["ads", "title_ar"]]) await makeNullable(pool, t, c, "VARCHAR(255)");
  await makeNullable(pool, "categories", "name_ar", "VARCHAR(120)");
  const evCols: [string, string][] = [
    ["gallery", "TEXT NULL"], ["doors_at", "DATETIME NULL"], ["map_url", "VARCHAR(500) NULL"],
    ["booking_mode", "ENUM('none','external','manual','online') NOT NULL DEFAULT 'none'"],
    ["booking_notice_en", "TEXT NULL"], ["booking_notice_ar", "TEXT NULL"], ["payment_methods", "VARCHAR(255) NULL"], ["payment_info_en", "TEXT NULL"], ["payment_info_ar", "TEXT NULL"],
    ["sales_start", "DATETIME NULL"], ["sales_end", "DATETIME NULL"], ["fee_per_ticket", "DECIMAL(10,2) NOT NULL DEFAULT 0"],
  ];
  for (const [c, d] of evCols) await addCol(pool, "events", c, d);
  await addCol(pool, "orders", "gateway_ref", "VARCHAR(120) NULL");
  const [pl] = await pool.query<RowDataPacket[]>("SELECT DATA_TYPE t FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='ads' AND COLUMN_NAME='placement'");
  if (pl[0]?.t === "enum") await pool.query("ALTER TABLE ads MODIFY placement VARCHAR(30) NOT NULL DEFAULT 'home'");
  await addCol(pool, "events", "organizer_id", "INT NULL");
  await addCol(pool, "events", "partner_logos", "TEXT NULL");
  await addCol(pool, "mail_log", "customer_id", "INT NULL");
  await addCol(pool, "mail_log", "kind", "VARCHAR(30) NULL");
  await addCol(pool, "mail_log", "resend_id", "VARCHAR(64) NULL");
  await addCol(pool, "mail_log", "status", "VARCHAR(20) NULL");
  await addCol(pool, "mail_log", "status_at", "DATETIME NULL");
  for (const [c, d] of [["customer_id", "INT NULL"], ["discount", "DECIMAL(10,2) NOT NULL DEFAULT 0"], ["points_used", "INT NOT NULL DEFAULT 0"], ["points_earned", "INT NOT NULL DEFAULT 0"], ["source", "VARCHAR(20) NOT NULL DEFAULT 'web'"]] as [string, string][]) await addCol(pool, "orders", c, d);
  await addCol(pool, "tickets", "customer_id", "INT NULL");
  for (const [c, d] of [["allow_self_cancel", "TINYINT(1) NOT NULL DEFAULT 1"], ["cancel_hours", "INT NOT NULL DEFAULT 24"], ["allow_transfer", "TINYINT(1) NOT NULL DEFAULT 1"], ["transfer_hours", "INT NOT NULL DEFAULT 1"]] as [string, string][]) await addCol(pool, "events", c, d);
  for (const [c, d] of [["google_id", "VARCHAR(64) NULL"], ["email_verified", "TINYINT(1) NOT NULL DEFAULT 1"], ["nfc_uid", "VARCHAR(40) NULL"]] as [string, string][]) await addCol(pool, "customers", c, d);
  await addUnique(pool, "customers", "uq_google", "google_id"); await addUnique(pool, "customers", "uq_nfc", "nfc_uid");
  await addCol(pool, "orders", "delivered_at", "DATETIME NULL");
  await addCol(pool, "events", "organizer", "VARCHAR(190) NULL");
  for (const [c, d] of [["stage_kind", "VARCHAR(20) NOT NULL DEFAULT 'stage'"], ["stage_label", "VARCHAR(60) NULL"], ["seated", "TINYINT(1) NOT NULL DEFAULT 0"], ["seat_rows", "INT NOT NULL DEFAULT 0"], ["seat_cols", "INT NOT NULL DEFAULT 0"]] as [string, string][]) await addCol(pool, "ticket_tiers", c, d);
  await addCol(pool, "ticket_tiers", "seat_mode", "VARCHAR(10) NOT NULL DEFAULT 'rows'");
  await addCol(pool, "ticket_tiers", "table_pricing", "VARCHAR(10) NOT NULL DEFAULT 'person'");
  await addCol(pool, "ticket_tiers", "min_guests", "INT NOT NULL DEFAULT 0");
  await addCol(pool, "ticket_tiers", "plan_cols", "INT NOT NULL DEFAULT 0");
  await addCol(pool, "events", "allow_balance", "TINYINT(1) NOT NULL DEFAULT 1");
  await addCol(pool, "orders", "proof_url", "VARCHAR(500) NULL");
  await addCol(pool, "orders", "proof_at", "DATETIME NULL");
  await addCol(pool, "ticket_tiers", "inc_keys", "VARCHAR(255) NULL");
  await addCol(pool, "ticket_tiers", "inc_ar", "TEXT NULL");
  await addCol(pool, "ticket_tiers", "inc_en", "TEXT NULL");
  await addCol(pool, "events", "views", "INT NOT NULL DEFAULT 0");
  await addCol(pool, "events", "book_views", "INT NOT NULL DEFAULT 0");
  await addCol(pool, "ticket_tiers", "plan_view", "VARCHAR(8) NOT NULL DEFAULT 'map'");
  await addCol(pool, "ticket_tiers", "plan_weight", "INT NOT NULL DEFAULT 1");
  await addCol(pool, "ticket_tiers", "plan_area", "VARCHAR(8) NOT NULL DEFAULT 'full'");
  await addCol(pool, "ticket_tiers", "plan_sections", "TEXT NULL");
  await addCol(pool, "events", "plan_stage_side", "VARCHAR(8) NOT NULL DEFAULT 'top'");
  await addCol(pool, "events", "plan_entrance_side", "VARCHAR(8) NOT NULL DEFAULT 'bottom'");
  // هوية Ceen: ألوان الفئات القديمة تتحوّل للألوان الجديدة
  for (const [o, n] of [["#EE1F6F", "#1D6CFF"], ["#F0EA1E", "#22D07A"], ["#6EC9C4", "#34B7F1"]]) await pool.query("UPDATE ticket_tiers SET color=? WHERE UPPER(color)=?", [n, o]);
  await addCol(pool, "tickets", "seat_label", "VARCHAR(12) NULL");
  await addCol(pool, "sponsor_packages", "popular", "TINYINT(1) NOT NULL DEFAULT 0");
  for (const [c, d] of [["entry_rules_en", "TEXT NULL"], ["entry_rules_ar", "TEXT NULL"], ["facilities", "VARCHAR(255) NULL"]] as [string, string][]) await addCol(pool, "events", c, d);
}

async function seedPackages(pool: Pool) {
  const [[c]] = (await pool.query<RowDataPacket[]>("SELECT COUNT(*) c FROM sponsor_packages")) as unknown as [RowDataPacket[]];
  if (c.c > 0) return;
  const pk: [string, string, number, string, string][] = [
    ["Bronze", "برونزي", 15000, "Logo on the website sponsors strip\nName mention at one event\n10 complimentary invitations", "اللوجو في شريط الرعاة بالموقع\nذكر الاسم في فعالية واحدة\n10 دعوات مجانية"],
    ["Silver", "فضي", 30000, "Everything in Bronze\nLogo on e-tickets\nSocial media mentions\n20 complimentary invitations", "كل مزايا البرونزي\nاللوجو على التذاكر الإلكترونية\nذكر على السوشيال ميديا\n20 دعوة مجانية"],
    ["Gold", "ذهبي", 50000, "Everything in Silver\nBranded booth at events\nLogo on the NFC card\n40 complimentary invitations", "كل مزايا الفضي\nبوث بعلامتكم في الفعاليات\nاللوجو على كارت NFC\n40 دعوة مجانية"],
    ["Platinum", "بلاتيني", 100000, "Everything in Gold\nVIP lounge access\nTitle sponsor placement on all campaigns\n80 complimentary invitations", "كل مزايا الذهبي\nدخول VIP lounge\nراعي رئيسي على كل الحملات\n80 دعوة مجانية"],
  ];
  let i = 0;
  const feats: [string, string, string, string, string, string][] = [
    ["Logo on the NFC card", "اللوجو على ضهر كارت NFC", "Full subscription period", "طول فترة الاشتراك", "Your logo sits in the official partners box on the back of the smart card every attendee uses to enter our events and pay inside — all year round.", "لوجو شركتك في خانة الشركاء الرسميين على ضهر الكارت الذكي اللي كل عميل بيدخل بيه الفعاليات ويدفع بيه جوه — في جيبه طول السنة."],
    ["Logo on social media", "اللوجو على السوشيال ميديا", "Every campaign during the subscription", "كل حملة خلال الاشتراك", "Your logo appears on our event posts, stories and announcement videos across Instagram, Facebook and TikTok.", "ظهور لوجو شركتك في بوستات وستوريز وفيديوهات إعلانات الفعاليات على إنستجرام وفيسبوك وتيك توك."],
    ["Logo on the website home page", "اللوجو في الصفحة الرئيسية للموقع", "Full subscription period", "طول فترة الاشتراك", "Your logo is shown in the sponsors strip on the home page, linked to your website or social page.", "لوجو شركتك في شريط الرعاة بالصفحة الرئيسية للموقع، ومربوط بموقعك أو صفحتك على السوشيال."],
  ];
  for (const [en, ar, m, ben, bar] of pk) {
    const [r] = await pool.query<ResultSetHeader>("INSERT INTO sponsor_packages (name_en,name_ar,price_monthly,price_yearly,benefits_en,benefits_ar,sort_order) VALUES (?,?,?,?,?,?,?)", [en, ar, m, m * 10, ben, bar, ++i]);
    let k = 0;
    for (const f of feats) await pool.query("INSERT INTO package_features (package_id,title_en,title_ar,duration_en,duration_ar,desc_en,desc_ar,sort_order) VALUES (?,?,?,?,?,?,?,?)", [r.insertId, ...f.slice(0, 2), ...f.slice(2, 4), ...f.slice(4, 6), ++k]);
  }
}

async function init(pool: Pool) {
  for (const sql of SCHEMA) await pool.query(sql);
  await migrate(pool);
  await seedPackages(pool);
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
   ('notch-media-launch','انطلاق Ceen','Ceen Launches','منصة جديدة تجمع الإعلانات والفعاليات والأخبار.','A new platform for ads, events and news.','تعلن Ceen عن إطلاق منصتها الجديدة.','Ceen is launching its new platform.',4,'pink','published')`);
  await pool.query(`INSERT INTO ads (advertiser,title_ar,title_en,text_ar,text_en,link_url,color,placement,status) VALUES
   ('Ceen','مساحتك هنا','Your ad here','وصّل علامتك لآلاف الزوار كل أسبوع.','Reach thousands of weekly visitors.','/advertise','lemon','home','active')`);
  await pool.query("INSERT IGNORE INTO settings (k,v) VALUES ('site_name','Ceen'),('whatsapp',''),('email','')");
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
