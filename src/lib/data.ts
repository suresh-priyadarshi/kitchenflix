import { db, pool } from '@/db';
import { categories, products, posts, pages, priceHistory } from '@/db/schema';
import { and, asc, desc, eq } from 'drizzle-orm';
import type { RowDataPacket } from 'mysql2/promise';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from './seed-data';
import { ensureSchema } from './schema-sql';
import { getSettings } from './settings';
import { slugify } from './format';
import {
  categoryFromRow,
  categoryFromSeed,
  pageFromRow,
  postFromRow,
  productFromRow,
  productFromSeed,
} from './mappers';
import type { CategoryRecord, PageRecord, PostRecord, ProductRecord } from './types';

export type { ProductRecord, CategoryRecord, PostRecord, PageRecord } from './types';

// ---------------------------------------------------------------------------
// Safe query wrapper. If a table/column is missing (database not updated to v5 yet),
// it tries to create it once, then retries. If the DB is unreachable it returns the fallback
// so the public site keeps rendering.
// ---------------------------------------------------------------------------
let healed = false;

async function q<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (!process.env.DATABASE_URL) return fallback;
  try {
    return await fn();
  } catch (e) {
    const err = e as { errno?: number; cause?: { errno?: number } };
    const errno = err?.errno ?? err?.cause?.errno;
    if (!healed && (errno === 1054 || errno === 1146)) {
      healed = true;
      try {
        await ensureSchema();
        return await fn();
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

const DAY = 24 * 60 * 60 * 1000;

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
async function decorate(list: ProductRecord[]): Promise<ProductRecord[]> {
  const settingsMap = await getSettings();
  const tag = settingsMap.amazon_tag;

  const history = await q(
    () => db.select().from(priceHistory).orderBy(asc(priceHistory.recordedAt)),
    [] as (typeof priceHistory.$inferSelect)[]
  );
  const byProduct = new Map<number, { price: number; at: number }[]>();
  for (const h of history) {
    const arr = byProduct.get(Number(h.productId)) || [];
    arr.push({ price: Number(h.price), at: new Date(h.recordedAt).getTime() });
    byProduct.set(Number(h.productId), arr);
  }

  const now = Date.now();
  for (const p of list) {
    if (!p.affiliateUrl && p.asin) {
      p.affiliateUrl = `https://www.amazon.in/dp/${p.asin}${tag ? `?tag=${tag}` : ''}`;
    }
    p.weekAgoPrice = p.previousPrice;

    const h = p.id ? byProduct.get(p.id) : undefined;
    if (h && h.length >= 2) {
      // price that was in effect about a week ago
      let ref: number | undefined;
      for (const e of h) if (e.at <= now - 6 * DAY) ref = e.price;
      if (ref !== undefined) p.weekAgoPrice = ref;

      // how long has today's price been the lowest?
      let lastLower = -1;
      h.forEach((e, idx) => {
        if (e.price < p.currentPrice) lastLower = idx;
      });
      const since = lastLower >= 0 ? h[Math.min(lastLower + 1, h.length - 1)].at : h[0].at;
      const days = Math.floor((now - since) / DAY);
      p.lowestInDays = days >= 14 ? days : 0;
    }
  }
  return list;
}

export async function getAllProductsAdmin(): Promise<ProductRecord[]> {
  const rows = await q(() => db.select().from(products).orderBy(desc(products.id)), []);
  return rows.map(productFromRow);
}

export async function getAllProducts(): Promise<ProductRecord[]> {
  const rows = await q(
    () => db.select().from(products).where(eq(products.isPublished, true)).orderBy(desc(products.id)),
    null as (typeof products.$inferSelect)[] | null
  );
  // sample products are shown only while the database is unreachable / not set up yet
  const list = rows ? rows.map(productFromRow) : INITIAL_PRODUCTS.map(productFromSeed);
  return decorate(list);
}

export async function getProductBySlug(slug: string): Promise<ProductRecord | undefined> {
  const all = await getAllProducts();
  return all.find((p) => p.slug === slug);
}

export async function getProductById(id: number): Promise<ProductRecord | undefined> {
  const rows = await q(() => db.select().from(products).where(eq(products.id, id)).limit(1), []);
  return rows[0] ? productFromRow(rows[0]) : undefined;
}

export async function getProductsByCategory(categorySlug: string): Promise<ProductRecord[]> {
  const all = await getAllProducts();
  return all.filter((p) => p.categorySlug === categorySlug);
}

export async function getWeeklyPriceDrops(): Promise<ProductRecord[]> {
  const all = await getAllProducts();
  const drop = (p: ProductRecord) =>
    p.weekAgoPrice && p.weekAgoPrice > 0 ? (p.weekAgoPrice - p.currentPrice) / p.weekAgoPrice : 0;
  return all.filter((p) => drop(p) >= 0.03).sort((a, b) => drop(b) - drop(a));
}

export async function getPriceHistoryFor(productId: number) {
  const rows = await q(
    () =>
      db
        .select()
        .from(priceHistory)
        .where(eq(priceHistory.productId, productId))
        .orderBy(desc(priceHistory.recordedAt))
        .limit(10),
    []
  );
  return rows.map((r) => ({ price: Number(r.price), at: new Date(r.recordedAt).toISOString() }));
}

export async function recordPrice(productId: number, price: number) {
  await db.insert(priceHistory).values({ productId, price });
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
const GROUP_ORDER = ['Cooking', 'Kitchen', 'Home'];

export async function getAllCategories(): Promise<CategoryRecord[]> {
  const rows = await q(
    () => db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
    null as (typeof categories.$inferSelect)[] | null
  );
  return rows ? rows.map(categoryFromRow) : INITIAL_CATEGORIES.map(categoryFromSeed);
}

export async function getCategoriesAdmin(): Promise<CategoryRecord[]> {
  const rows = await q(
    () => db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
    []
  );
  return rows.map(categoryFromRow);
}

export async function getCategoriesWithStats() {
  const [cats, prods] = await Promise.all([getAllCategories(), getAllProducts()]);
  return cats.map((c) => {
    const list = prods.filter((p) => p.categorySlug === c.slug);
    const startingPrice = list.length ? Math.min(...list.map((p) => p.currentPrice)) : c.startingPrice;
    const pick =
      list.find((p) => p.isEditorPick || p.badge === 'Best Overall') ??
      [...list].sort((a, b) => b.score.totalScore - a.score.totalScore)[0];
    return { ...c, count: list.length, startingPrice, pick };
  });
}

export function groupCategories<T extends { groupName: string }>(cats: T[]) {
  const groups = new Map<string, T[]>();
  for (const c of cats) {
    const arr = groups.get(c.groupName) || [];
    arr.push(c);
    groups.set(c.groupName, arr);
  }
  return [...groups.entries()].sort((a, b) => {
    const ai = GROUP_ORDER.indexOf(a[0]);
    const bi = GROUP_ORDER.indexOf(b[0]);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });
}

// ---------------------------------------------------------------------------
// Brands (derived from products)
// ---------------------------------------------------------------------------
export async function getBrands() {
  const all = await getAllProducts();
  const map = new Map<string, { name: string; slug: string; count: number }>();
  for (const p of all) {
    const slug = slugify(p.brand);
    const cur = map.get(slug);
    if (cur) cur.count++;
    else map.set(slug, { name: p.brand, slug, count: 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count);
}

// ---------------------------------------------------------------------------
// Posts (blog / buying guides)
// ---------------------------------------------------------------------------
export async function getPosts(opts: { includeDrafts?: boolean; categorySlug?: string; limit?: number } = {}) {
  const rows = await q(
    () => {
      const conds: ReturnType<typeof eq>[] = [];
      if (!opts.includeDrafts) conds.push(eq(posts.isPublished, true));
      if (opts.categorySlug) conds.push(eq(posts.categorySlug, opts.categorySlug));
      return db
        .select()
        .from(posts)
        .where(conds.length ? and(...conds) : undefined)
        .orderBy(desc(posts.publishedAt));
    },
    [] as (typeof posts.$inferSelect)[]
  );
  const list = rows.map(postFromRow).filter((p) => opts.includeDrafts || new Date(p.publishedAt).getTime() <= Date.now() + DAY);
  return opts.limit ? list.slice(0, opts.limit) : list;
}

export async function getPostBySlug(slug: string): Promise<PostRecord | undefined> {
  const rows = await q(
    () => db.select().from(posts).where(and(eq(posts.slug, slug), eq(posts.isPublished, true))).limit(1),
    []
  );
  return rows[0] ? postFromRow(rows[0]) : undefined;
}

export async function getPostById(id: number): Promise<PostRecord | undefined> {
  const rows = await q(() => db.select().from(posts).where(eq(posts.id, id)).limit(1), []);
  return rows[0] ? postFromRow(rows[0]) : undefined;
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------
export async function getPages(): Promise<PageRecord[]> {
  const rows = await q(
    () => db.select().from(pages).orderBy(asc(pages.sortOrder), asc(pages.id)),
    []
  );
  return rows.map(pageFromRow);
}

export async function getPageBySlug(slug: string): Promise<PageRecord | undefined> {
  const rows = await q(() => db.select().from(pages).where(eq(pages.slug, slug)).limit(1), []);
  return rows[0] ? pageFromRow(rows[0]) : undefined;
}

export async function getPageById(id: number): Promise<PageRecord | undefined> {
  const rows = await q(() => db.select().from(pages).where(eq(pages.id, id)).limit(1), []);
  return rows[0] ? pageFromRow(rows[0]) : undefined;
}

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------
export async function getMediaList() {
  if (!process.env.DATABASE_URL) return [];
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      'SELECT id, name, mime, size, created_at FROM media ORDER BY id DESC LIMIT 200'
    );
    return rows.map((r) => ({
      id: Number(r.id),
      name: String(r.name),
      mime: String(r.mime),
      size: Number(r.size),
      createdAt: new Date(r.created_at).toISOString(),
    }));
  } catch {
    return [];
  }
}
