'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { asc, eq } from 'drizzle-orm';
import type { ResultSetHeader } from 'mysql2/promise';
import { db, pool } from '@/db';
import { categories, pages, posts, priceHistory, products, settings } from '@/db/schema';
import { COOKIE_NAME, adminConfigured, assertAdmin, checkPassword, makeToken } from '@/lib/auth';
import { calculateIndianKitchenScore } from '@/lib/scoring';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '@/lib/seed-data';
import { DEFAULT_PAGES } from '@/lib/default-pages';
import { ensureSchema } from '@/lib/schema-sql';
import { SETTING_DEFS } from '@/lib/settings';
import { slugify } from '@/lib/format';
import { amazonConfigured, fetchItems } from '@/lib/amazon';
import { bool, lines, num, parseFaqs, parseSpecs, str } from '@/lib/form';
import { productFromSeed, productToRow } from '@/lib/mappers';
import type { ProductInput } from '@/lib/types';

const RESERVED_PAGE_SLUGS = [
  'admin', 'api', 'blog', 'category', 'product', 'compare', 'brands', 'media',
  'sitemap.xml', 'robots.txt', '_next', 'favicon.ico',
];

function refreshSite() {
  revalidatePath('/', 'layout');
}

const isDuplicate = (e: unknown) => {
  const err = e as { errno?: number; cause?: { errno?: number } };
  return (err?.errno ?? err?.cause?.errno) === 1062;
};

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------
export async function loginAction(fd: FormData) {
  if (!adminConfigured()) redirect('/admin?error=noconfig');
  if (!checkPassword(String(fd.get('password') || ''))) redirect('/admin?error=password');
  const store = await cookies();
  store.set(COOKIE_NAME, makeToken(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  redirect('/admin');
}

export async function logoutAction() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
  redirect('/admin');
}

// ---------------------------------------------------------------------------
// Database tools
// ---------------------------------------------------------------------------
async function insertDefaultPagesIfEmpty() {
  const existing = await db.select({ id: pages.id }).from(pages).limit(1);
  if (existing.length > 0) return 0;
  for (const p of DEFAULT_PAGES) {
    await db.insert(pages).values({
      slug: p.slug,
      title: p.title,
      content: p.content,
      seoDescription: p.seoDescription,
      inFooter: true,
      sortOrder: p.sortOrder,
    });
  }
  return DEFAULT_PAGES.length;
}

export async function updateDatabaseAction() {
  await assertAdmin();
  const res = await ensureSchema();
  if (!res.ok) {
    redirect(`/admin?db=error&msg=${encodeURIComponent(res.errors.slice(0, 3).join(' | ').slice(0, 400))}`);
  }
  try {
    await insertDefaultPagesIfEmpty();
  } catch (e) {
    redirect(`/admin?db=error&msg=${encodeURIComponent((e as Error).message.slice(0, 300))}`);
  }
  refreshSite();
  redirect('/admin?db=ok');
}

export async function importSampleDataAction() {
  await assertAdmin();
  await ensureSchema();
  let order = 0;
  for (const c of INITIAL_CATEGORIES) {
    await db
      .insert(categories)
      .values({ ...c, sortOrder: order++ })
      .onDuplicateKeyUpdate({ set: { name: c.name } });
  }
  for (const seed of INITIAL_PRODUCTS) {
    const p = productFromSeed(seed);
    const { id: _id, updatedAt: _u, weekAgoPrice: _w, ...input } = p;
    const exists = await db.select({ id: products.id }).from(products).where(eq(products.slug, p.slug)).limit(1);
    if (exists.length) continue;
    const res = (await db.insert(products).values(productToRow(input))) as unknown as [ResultSetHeader];
    await db.insert(priceHistory).values({ productId: Number(res[0].insertId), price: p.currentPrice });
  }
  refreshSite();
  redirect('/admin?db=sample');
}

// ---------------------------------------------------------------------------
// Products
// ---------------------------------------------------------------------------
export async function saveProductAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id')) || 0;
  const back = `/admin/products/${id || 'new'}`;

  const title = str(fd, 'title');
  const brand = str(fd, 'brand');
  if (!title || !brand) redirect(`${back}?error=required`);

  const categorySlug = str(fd, 'categorySlug');
  const cat = await db.select().from(categories).where(eq(categories.slug, categorySlug)).limit(1);
  const categoryName =
    cat[0]?.name || INITIAL_CATEGORIES.find((c) => c.slug === categorySlug)?.name || categorySlug;

  const score = calculateIndianKitchenScore({
    indianCookingFit: num(fd, 'indianCookingFit', 85),
    spaceFit: num(fd, 'spaceFit', 85),
    powerVoltage: num(fd, 'powerVoltage', 85),
    serviceWarranty: num(fd, 'serviceWarranty', 85),
    valueForMoney: num(fd, 'valueForMoney', 85),
  });

  let old: typeof products.$inferSelect | undefined;
  if (id) {
    const rows = await db.select().from(products).where(eq(products.id, id)).limit(1);
    old = rows[0];
  }

  const currentPrice = num(fd, 'currentPrice');
  const mrp = num(fd, 'mrp', currentPrice);
  let previousPrice = num(fd, 'previousPrice', 0);
  if (!previousPrice) {
    previousPrice =
      old && Number(old.currentPrice) !== currentPrice ? Number(old.currentPrice) : Number(old?.previousPrice ?? currentPrice);
  }
  const flipkartRaw = str(fd, 'flipkartPrice');

  const input: ProductInput = {
    slug: slugify(str(fd, 'slug') || title),
    categorySlug,
    categoryName,
    brand,
    title,
    asin: str(fd, 'asin') || null,
    isEditorPick: bool(fd, 'isEditorPick'),
    badge: str(fd, 'badge'),
    isPublished: bool(fd, 'isPublished'),
    amazonRating: String(num(fd, 'amazonRating', 4.3).toFixed(1)),
    amazonReviewCount: num(fd, 'amazonReviewCount', 100),
    currentPrice,
    previousPrice,
    mrp,
    lowestInDays: num(fd, 'lowestInDays', 0),
    affiliateUrl: str(fd, 'affiliateUrl'),
    flipkartPrice: flipkartRaw ? num(fd, 'flipkartPrice') : null,
    flipkartUrl: str(fd, 'flipkartUrl'),
    specs: parseSpecs(String(fd.get('specs') || '')),
    score,
    pros: lines(fd, 'pros'),
    cons: lines(fd, 'cons'),
    verdict: str(fd, 'verdict'),
    bestFor: str(fd, 'bestFor'),
    goodFit: lines(fd, 'goodFit'),
    skipIf: lines(fd, 'skipIf'),
    careTips: lines(fd, 'careTips'),
    faqs: parseFaqs(String(fd.get('faqs') || '')),
    images: lines(fd, 'images'),
    details: String(fd.get('details') || '').trim(),
    warranty: str(fd, 'warranty'),
  };

  if (!input.currentPrice) redirect(`${back}?error=price`);
  if (!input.affiliateUrl && !input.asin) redirect(`${back}?error=link`);

  try {
    if (id) {
      await db.update(products).set(productToRow(input)).where(eq(products.id, id));
      if (old && Number(old.currentPrice) !== input.currentPrice) {
        await db.insert(priceHistory).values({ productId: id, price: input.currentPrice });
      }
    } else {
      const res = (await db.insert(products).values(productToRow(input))) as unknown as [ResultSetHeader];
      await db.insert(priceHistory).values({ productId: Number(res[0].insertId), price: input.currentPrice });
    }
  } catch (e) {
    if (isDuplicate(e)) redirect(`${back}?error=slug`);
    throw e;
  }

  refreshSite();
  redirect('/admin/products?saved=1');
}

export async function deleteProductAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id'));
  if (id) {
    await db.delete(products).where(eq(products.id, id));
    await db.delete(priceHistory).where(eq(priceHistory.productId, id));
  }
  refreshSite();
  redirect('/admin/products?deleted=1');
}

export async function bulkPricesAction(fd: FormData) {
  await assertAdmin();
  let changed = 0;
  for (const key of fd.keys()) {
    if (!key.startsWith('price_')) continue;
    const id = Number(key.slice(6));
    if (!id) continue;
    const price = num(fd, key, 0);
    const oldPrice = num(fd, `old_${id}`, 0);
    const mrp = num(fd, `mrp_${id}`, 0);
    const oldMrp = num(fd, `oldmrp_${id}`, 0);
    if (!price) continue;
    if (price !== oldPrice || (mrp && mrp !== oldMrp)) {
      const set: Partial<typeof products.$inferInsert> = { currentPrice: price };
      if (price !== oldPrice) set.previousPrice = oldPrice || price;
      if (mrp) set.mrp = mrp;
      await db.update(products).set(set).where(eq(products.id, id));
      if (price !== oldPrice) await db.insert(priceHistory).values({ productId: id, price });
      changed++;
    }
  }
  refreshSite();
  redirect(`/admin/products?prices=${changed}`);
}

// ---------------------------------------------------------------------------
// Categories
// ---------------------------------------------------------------------------
export async function saveCategoryAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id')) || 0;
  const name = str(fd, 'name');
  if (!name) redirect('/admin/categories?error=name');
  const slug = slugify(str(fd, 'slug') || name);

  const values = {
    slug,
    name,
    groupName: str(fd, 'groupName') || 'Kitchen',
    startingPrice: num(fd, 'startingPrice', 0),
    intro: String(fd.get('intro') || '').trim(),
    faqs: JSON.stringify(parseFaqs(String(fd.get('faqs') || ''))),
    seoTitle: str(fd, 'seoTitle'),
    seoDescription: str(fd, 'seoDescription'),
    sortOrder: num(fd, 'sortOrder', 0),
    image: str(fd, 'image'),
  };

  try {
    if (id) {
      const rows = await db.select().from(categories).where(eq(categories.id, id)).limit(1);
      const oldSlug = rows[0]?.slug;
      await db.update(categories).set(values).where(eq(categories.id, id));
      // keep products in sync when a category is renamed / re-slugged
      if (oldSlug) {
        await db
          .update(products)
          .set({ categorySlug: slug, categoryName: name })
          .where(eq(products.categorySlug, oldSlug));
        if (oldSlug !== slug) {
          await db.update(posts).set({ categorySlug: slug }).where(eq(posts.categorySlug, oldSlug));
        }
      }
    } else {
      await db.insert(categories).values(values);
    }
  } catch (e) {
    if (isDuplicate(e)) redirect(`/admin/categories?${id ? `edit=${id}&` : ''}error=slug`);
    throw e;
  }
  refreshSite();
  redirect('/admin/categories?saved=1');
}

export async function deleteCategoryAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id'));
  if (id) await db.delete(categories).where(eq(categories.id, id));
  refreshSite();
  redirect('/admin/categories?deleted=1');
}

// ---------------------------------------------------------------------------
// Blog posts
// ---------------------------------------------------------------------------
export async function savePostAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id')) || 0;
  const back = `/admin/posts/${id || 'new'}`;
  const title = str(fd, 'title');
  if (!title) redirect(`${back}?error=title`);

  const when = str(fd, 'publishedAt');
  const publishedAt = when && !Number.isNaN(new Date(when).getTime()) ? new Date(when) : new Date();

  const values = {
    slug: slugify(str(fd, 'slug') || title),
    title,
    excerpt: String(fd.get('excerpt') || '').trim(),
    content: String(fd.get('content') || ''),
    categorySlug: str(fd, 'categorySlug'),
    coverImage: str(fd, 'coverImage'),
    isPublished: bool(fd, 'isPublished'),
    featured: bool(fd, 'featured'),
    publishedAt,
    seoTitle: str(fd, 'seoTitle'),
    seoDescription: str(fd, 'seoDescription'),
  };

  try {
    if (id) await db.update(posts).set(values).where(eq(posts.id, id));
    else await db.insert(posts).values(values);
  } catch (e) {
    if (isDuplicate(e)) redirect(`${back}?error=slug`);
    throw e;
  }
  refreshSite();
  redirect('/admin/posts?saved=1');
}

export async function deletePostAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id'));
  if (id) await db.delete(posts).where(eq(posts.id, id));
  refreshSite();
  redirect('/admin/posts?deleted=1');
}

// ---------------------------------------------------------------------------
// Static pages (About, Methodology, Contact, ...)
// ---------------------------------------------------------------------------
export async function savePageAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id')) || 0;
  const back = `/admin/pages/${id || 'new'}`;
  const title = str(fd, 'title');
  if (!title) redirect(`${back}?error=title`);
  const slug = slugify(str(fd, 'slug') || title);
  if (!slug || RESERVED_PAGE_SLUGS.includes(slug)) redirect(`${back}?error=reserved`);

  const values = {
    slug,
    title,
    content: String(fd.get('content') || ''),
    seoDescription: str(fd, 'seoDescription'),
    inFooter: bool(fd, 'inFooter'),
    sortOrder: num(fd, 'sortOrder', 0),
  };

  try {
    if (id) await db.update(pages).set(values).where(eq(pages.id, id));
    else await db.insert(pages).values(values);
  } catch (e) {
    if (isDuplicate(e)) redirect(`${back}?error=slug`);
    throw e;
  }
  refreshSite();
  redirect('/admin/pages?saved=1');
}

export async function deletePageAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id'));
  if (id) await db.delete(pages).where(eq(pages.id, id));
  refreshSite();
  redirect('/admin/pages?deleted=1');
}

// ---------------------------------------------------------------------------
// Site settings
// ---------------------------------------------------------------------------
export async function saveSettingsAction(fd: FormData) {
  await assertAdmin();
  for (const def of SETTING_DEFS) {
    if (!fd.has(def.key)) continue;
    const v = String(fd.get(def.key) ?? '').trim();
    await db.insert(settings).values({ k: def.key, v }).onDuplicateKeyUpdate({ set: { v } });
  }
  refreshSite();
  redirect('/admin/settings?saved=1');
}

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------
export async function deleteMediaAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id'));
  if (id) await pool.query('DELETE FROM media WHERE id = ?', [id]);
  redirect('/admin/media?deleted=1');
}


// ---------------------------------------------------------------------------
// Amazon price refresh (needs Creators API credentials)
// ---------------------------------------------------------------------------
export async function refreshAmazonPricesAction() {
  await assertAdmin();
  if (!amazonConfigured()) redirect('/admin/products?amazonerr=API%20not%20connected');

  const rows = await db.select().from(products).orderBy(asc(products.updatedAt)).limit(300);
  const batch = rows.filter((r) => r.asin).slice(0, 50);
  let changed = 0;
  let failed = '';

  for (let i = 0; i < batch.length; i += 10) {
    const chunk = batch.slice(i, i + 10);
    try {
      const items = await fetchItems(chunk.map((r) => String(r.asin).toUpperCase()));
      for (const r of chunk) {
        const it = items.get(String(r.asin).toUpperCase());
        if (!it || !it.price) continue;
        const id = Number(r.id);
        if (it.price !== Number(r.currentPrice)) {
          const set: Partial<typeof products.$inferInsert> = { currentPrice: it.price, previousPrice: Number(r.currentPrice) };
          if (it.mrp && it.mrp >= it.price) set.mrp = it.mrp;
          await db.update(products).set(set).where(eq(products.id, id));
          await db.insert(priceHistory).values({ productId: id, price: it.price });
          changed++;
        } else {
          await db.update(products).set({ updatedAt: new Date() }).where(eq(products.id, id));
        }
      }
    } catch (e) {
      failed = (e as Error).message;
      break;
    }
    if (i + 10 < batch.length) await new Promise((res) => setTimeout(res, 1100)); // API limit: 1 request/second
  }

  refreshSite();
  redirect(`/admin/products?amazon=${changed}${failed ? `&amazonerr=${encodeURIComponent(failed.slice(0, 200))}` : ''}`);
}
