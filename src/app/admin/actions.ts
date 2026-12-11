'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { eq, inArray } from 'drizzle-orm';
import type { ResultSetHeader } from 'mysql2/promise';
import { db } from '@/db';
import { categories, pages, posts, priceHistory, products, settings } from '@/db/schema';
import { COOKIE_NAME, adminConfigured, assertAdmin, checkPassword, makeToken } from '@/lib/auth';
import { calculateScore } from '@/lib/scoring';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '@/lib/seed-data';
import { DEFAULT_PAGES } from '@/lib/default-pages';
import { ensureSchema } from '@/lib/schema-sql';
import { SETTING_DEFS } from '@/lib/settings';
import { slugify } from '@/lib/format';
import { isHtmlContent, sanitizeHtml } from '@/lib/html';
import { sanitizeSvg } from '@/lib/svg';
import { amazonConfigured } from '@/lib/amazon';
import { refreshBatch } from '@/lib/price-refresh';
import { deleteMedia, updateMedia } from '@/lib/media';
import { bool, lines, num, parseFaqs, parseSpecs, str } from '@/lib/form';
import { productFromSeed, productToRow } from '@/lib/mappers';
import type { ProductInput } from '@/lib/types';

// Editor content is HTML: strip anything unsafe before saving. Old Markdown content is kept as is.
const cleanContent = (v: FormDataEntryValue | null) => {
  const raw = String(v ?? '');
  return isHtmlContent(raw) ? sanitizeHtml(raw) : raw.trim();
};

// Top-level addresses used by the site itself. Categories and pages cannot use these.
const RESERVED_PAGE_SLUGS = [
  'admin', 'api', 'blog', 'category', 'product', 'compare', 'brands', 'media',
  'sitemap.xml', 'robots.txt', '_next', 'favicon.ico',
];

// A category and a static page share the same /slug space, so they must not clash.
async function slugTaken(slug: string, ignore: { categoryId?: number; pageId?: number }) {
  const cats = await db.select({ id: categories.id }).from(categories).where(eq(categories.slug, slug)).limit(1);
  if (cats[0] && Number(cats[0].id) !== (ignore.categoryId ?? -1)) return true;
  const pg = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).limit(1);
  return Boolean(pg[0] && Number(pg[0].id) !== (ignore.pageId ?? -1));
}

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
  if (!checkPassword(String(fd.get('password') || ''))) {
    await new Promise((res) => setTimeout(res, 1200)); // slows down password guessing
    redirect('/admin?error=password');
  }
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

  const score = calculateScore({
    performance: num(fd, 'performance', 85),
    build: num(fd, 'build', 85),
    features: num(fd, 'features', 85),
    service: num(fd, 'service', 85),
    value: num(fd, 'value', 85),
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
    details: cleanContent(fd.get('details')),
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

// Publish / hide / delete many products at once (checkboxes in the products list).
export async function bulkProductsAction(fd: FormData) {
  await assertAdmin();
  const op = str(fd, 'op');
  const ids = fd.getAll('ids').map((v) => Number(v)).filter(Boolean);
  if (!ids.length) redirect('/admin/products?bulk=none');

  if (op === 'publish' || op === 'hide') {
    await db.update(products).set({ isPublished: op === 'publish' }).where(inArray(products.id, ids));
  } else if (op === 'delete') {
    await db.delete(priceHistory).where(inArray(priceHistory.productId, ids));
    await db.delete(products).where(inArray(products.id, ids));
  } else {
    redirect('/admin/products');
  }
  refreshSite();
  redirect(`/admin/products?bulk=${op}&n=${ids.length}`);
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
  if (!slug || RESERVED_PAGE_SLUGS.includes(slug) || (await slugTaken(slug, { categoryId: id }))) {
    redirect(`/admin/categories?${id ? `edit=${id}&` : ''}error=reserved`);
  }

  const values = {
    slug,
    name,
    groupName: str(fd, 'groupName') || 'Kitchen',
    startingPrice: num(fd, 'startingPrice', 0),
    pageTitle: str(fd, 'pageTitle'),
    shortDescription: str(fd, 'shortDescription').slice(0, 300),
    intro: cleanContent(fd.get('intro')),
    faqs: JSON.stringify(parseFaqs(String(fd.get('faqs') || ''))),
    seoTitle: str(fd, 'seoTitle'),
    seoDescription: str(fd, 'seoDescription'),
    sortOrder: num(fd, 'sortOrder', 0),
    image: str(fd, 'image'),
    icon: str(fd, 'icon').slice(0, 8),
    iconSvg: sanitizeSvg(String(fd.get('iconSvg') || '')),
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
    content: cleanContent(fd.get('content')),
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

export async function togglePostAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id'));
  if (id) {
    const rows = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
    if (rows[0]) await db.update(posts).set({ isPublished: !rows[0].isPublished }).where(eq(posts.id, id));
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
  if (!slug || RESERVED_PAGE_SLUGS.includes(slug) || (await slugTaken(slug, { pageId: id }))) {
    redirect(`${back}?error=reserved`);
  }

  const values = {
    slug,
    title,
    content: cleanContent(fd.get('content')),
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
  if (id) await deleteMedia(id);
  redirect('/admin/media?deleted=1');
}

export async function updateMediaAction(fd: FormData) {
  await assertAdmin();
  const id = Number(str(fd, 'id'));
  if (!id) redirect('/admin/media');
  const title = str(fd, 'title');
  const slug = slugify(str(fd, 'slug') || title).slice(0, 150);
  await updateMedia(id, { title, alt: str(fd, 'alt'), slug });
  refreshSite();
  redirect(`/admin/media?edit=${id}&saved=1`);
}

// ---------------------------------------------------------------------------
// Amazon price refresh (needs Creators API credentials)
// ---------------------------------------------------------------------------
export async function refreshAmazonPricesAction() {
  await assertAdmin();
  if (!amazonConfigured()) redirect('/admin/products?amazonerr=API%20not%20connected');
  const r = await refreshBatch(50);
  refreshSite();
  redirect(`/admin/products?amazon=${r.changed}${r.error ? `&amazonerr=${encodeURIComponent(r.error.slice(0, 200))}` : ''}`);
}
