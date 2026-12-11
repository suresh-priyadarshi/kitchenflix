import { pool } from '@/db';
import type { RowDataPacket } from 'mysql2/promise';

const CS = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4';

const CREATES = [
  `CREATE TABLE IF NOT EXISTS categories (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(120) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    group_name VARCHAR(60) NOT NULL,
    starting_price INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ${CS}`,
  `CREATE TABLE IF NOT EXISTS products (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(180) NOT NULL UNIQUE,
    category_slug VARCHAR(120) NOT NULL,
    category_name VARCHAR(120) NOT NULL,
    brand VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    asin VARCHAR(32) DEFAULT '',
    is_editor_pick TINYINT(1) NOT NULL DEFAULT 0,
    amazon_rating DECIMAL(2,1) NOT NULL DEFAULT 4.3,
    amazon_review_count INT NOT NULL DEFAULT 100,
    current_price INT NOT NULL,
    previous_price INT NOT NULL,
    mrp INT NOT NULL,
    lowest_in_days INT NOT NULL DEFAULT 0,
    affiliate_url TEXT NOT NULL,
    specs LONGTEXT NOT NULL,
    score LONGTEXT NOT NULL,
    pros LONGTEXT NOT NULL,
    cons LONGTEXT NOT NULL,
    verdict TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ${CS}`,
  `CREATE TABLE IF NOT EXISTS posts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(200) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    excerpt TEXT NULL,
    content LONGTEXT NULL,
    category_slug VARCHAR(120) NOT NULL DEFAULT '',
    cover_image TEXT NULL,
    is_published TINYINT(1) NOT NULL DEFAULT 1,
    featured TINYINT(1) NOT NULL DEFAULT 0,
    published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    seo_title VARCHAR(255) NOT NULL DEFAULT '',
    seo_description VARCHAR(300) NOT NULL DEFAULT '',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ${CS}`,
  `CREATE TABLE IF NOT EXISTS pages (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(160) NOT NULL UNIQUE,
    title VARCHAR(255) NOT NULL,
    content LONGTEXT NULL,
    seo_description VARCHAR(300) NOT NULL DEFAULT '',
    in_footer TINYINT(1) NOT NULL DEFAULT 1,
    sort_order INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ${CS}`,
  `CREATE TABLE IF NOT EXISTS settings (
    k VARCHAR(100) NOT NULL PRIMARY KEY,
    v TEXT NULL
  ) ${CS}`,
  `CREATE TABLE IF NOT EXISTS price_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product_id INT NOT NULL,
    price INT NOT NULL,
    recorded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_ph_product (product_id)
  ) ${CS}`,
  `CREATE TABLE IF NOT EXISTS media (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    mime VARCHAR(60) NOT NULL,
    size INT NOT NULL DEFAULT 0,
    title VARCHAR(255) NOT NULL DEFAULT '',
    alt_text VARCHAR(255) NOT NULL DEFAULT '',
    slug VARCHAR(200) NOT NULL DEFAULT '',
    data MEDIUMBLOB NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) ${CS}`,
];

// Columns added in v5. Each one is attempted separately; "duplicate column" errors are ignored,
// so this is safe to run any number of times.
const ALTERS = [
  `ALTER TABLE categories ADD COLUMN intro TEXT NULL`,
  `ALTER TABLE categories ADD COLUMN faqs TEXT NULL`,
  `ALTER TABLE categories ADD COLUMN page_title VARCHAR(255) NOT NULL DEFAULT ''`,
  `ALTER TABLE categories ADD COLUMN short_description VARCHAR(300) NOT NULL DEFAULT ''`,
  `ALTER TABLE categories ADD COLUMN seo_title VARCHAR(255) NOT NULL DEFAULT ''`,
  `ALTER TABLE categories ADD COLUMN seo_description VARCHAR(300) NOT NULL DEFAULT ''`,
  `ALTER TABLE categories ADD COLUMN sort_order INT NOT NULL DEFAULT 0`,
  `ALTER TABLE categories ADD COLUMN image TEXT NULL`,
  `ALTER TABLE categories ADD COLUMN icon VARCHAR(16) NOT NULL DEFAULT ''`,
  `ALTER TABLE categories ADD COLUMN icon_svg TEXT NULL`,
  `ALTER TABLE products ADD COLUMN badge VARCHAR(40) NOT NULL DEFAULT ''`,
  `ALTER TABLE products ADD COLUMN is_published TINYINT(1) NOT NULL DEFAULT 1`,
  `ALTER TABLE products ADD COLUMN flipkart_price INT NULL`,
  `ALTER TABLE products ADD COLUMN flipkart_url TEXT NULL`,
  `ALTER TABLE products ADD COLUMN best_for VARCHAR(255) NOT NULL DEFAULT ''`,
  `ALTER TABLE products ADD COLUMN good_fit TEXT NULL`,
  `ALTER TABLE products ADD COLUMN skip_if TEXT NULL`,
  `ALTER TABLE products ADD COLUMN care_tips TEXT NULL`,
  `ALTER TABLE products ADD COLUMN faqs TEXT NULL`,
  `ALTER TABLE products ADD COLUMN images TEXT NULL`,
  `ALTER TABLE products ADD COLUMN details LONGTEXT NULL`,
  `ALTER TABLE products ADD COLUMN warranty VARCHAR(120) NOT NULL DEFAULT ''`,
  `ALTER TABLE media ADD COLUMN title VARCHAR(255) NOT NULL DEFAULT ''`,
  `ALTER TABLE media ADD COLUMN alt_text VARCHAR(255) NOT NULL DEFAULT ''`,
  `ALTER TABLE media ADD COLUMN slug VARCHAR(200) NOT NULL DEFAULT ''`,
];

export interface SchemaResult {
  ok: boolean;
  errors: string[];
}

export async function ensureSchema(): Promise<SchemaResult> {
  const errors: string[] = [];
  for (const sql of CREATES) {
    try {
      await pool.query(sql);
    } catch (e) {
      errors.push(`${sql.slice(0, 48).replace(/\s+/g, ' ')}… → ${(e as Error).message}`);
    }
  }
  for (const sql of ALTERS) {
    try {
      await pool.query(sql);
    } catch (e) {
      const errno = (e as { errno?: number }).errno;
      if (errno === 1060 || errno === 1061) continue; // already exists
      errors.push(`${sql.slice(0, 70)} → ${(e as Error).message}`);
    }
  }
  return { ok: errors.length === 0, errors };
}

export interface TableStatus {
  table: string;
  ok: boolean;
  count: number;
  note?: string;
}

export async function probeSchema(): Promise<TableStatus[]> {
  const out: TableStatus[] = [];
  const tables = ['categories', 'products', 'posts', 'pages', 'settings', 'price_history', 'media'];
  for (const t of tables) {
    try {
      const [rows] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS c FROM ${t}`);
      out.push({ table: t, ok: true, count: Number(rows[0]?.c ?? 0) });
    } catch (e) {
      out.push({ table: t, ok: false, count: 0, note: (e as Error).message });
    }
  }
  // v5 columns present?
  try {
    const [cols] = await pool.query<RowDataPacket[]>(`SHOW COLUMNS FROM products LIKE 'badge'`);
    const p = out.find((x) => x.table === 'products');
    if (p && p.ok && cols.length === 0) {
      p.ok = false;
      p.note = 'v5 columns missing — run "Update database"';
    }
  } catch {
    // ignore
  }
  return out;
}
