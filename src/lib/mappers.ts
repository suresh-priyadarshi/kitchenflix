import type { products, categories, posts, pages } from '@/db/schema';
import type {
  CategoryRecord,
  PageRecord,
  PostRecord,
  ProductInput,
  ProductRecord,
} from './types';
import type { SeedProduct } from './seed-data';
import { normalizeScore } from './scoring';

type ProductRow = typeof products.$inferSelect;
type CategoryRow = typeof categories.$inferSelect;
type PostRow = typeof posts.$inferSelect;
type PageRow = typeof pages.$inferSelect;

export function parseJson<T>(v: unknown, fallback: T): T {
  if (v === null || v === undefined || v === '') return fallback;
  if (typeof v === 'string') {
    try {
      return JSON.parse(v) as T;
    } catch {
      return fallback;
    }
  }
  return v as T;
}

const iso = (d: unknown): string =>
  d instanceof Date ? d.toISOString() : d ? String(d) : '';

export function productFromRow(r: ProductRow): ProductRecord {
  return {
    id: Number(r.id),
    slug: r.slug,
    categorySlug: r.categorySlug,
    categoryName: r.categoryName,
    brand: r.brand,
    title: r.title,
    asin: r.asin || null,
    isEditorPick: Boolean(r.isEditorPick),
    badge: r.badge || '',
    isPublished: Boolean(r.isPublished),
    amazonRating: String(r.amazonRating),
    amazonReviewCount: Number(r.amazonReviewCount),
    currentPrice: Number(r.currentPrice),
    previousPrice: Number(r.previousPrice),
    mrp: Number(r.mrp),
    lowestInDays: Number(r.lowestInDays || 0),
    affiliateUrl: r.affiliateUrl || '',
    flipkartPrice: r.flipkartPrice === null || r.flipkartPrice === undefined ? null : Number(r.flipkartPrice),
    flipkartUrl: r.flipkartUrl || '',
    specs: parseJson(r.specs, {}),
    score: normalizeScore(parseJson<unknown>(r.score, null)),
    pros: parseJson(r.pros, []),
    cons: parseJson(r.cons, []),
    verdict: r.verdict || '',
    bestFor: r.bestFor || '',
    goodFit: parseJson(r.goodFit, []),
    skipIf: parseJson(r.skipIf, []),
    careTips: parseJson(r.careTips, []),
    faqs: parseJson(r.faqs, []),
    images: parseJson(r.images, []),
    details: r.details || '',
    warranty: r.warranty || '',
    updatedAt: iso(r.updatedAt),
  };
}

export function productToRow(p: ProductInput): typeof products.$inferInsert {
  return {
    slug: p.slug,
    categorySlug: p.categorySlug,
    categoryName: p.categoryName,
    brand: p.brand,
    title: p.title,
    asin: p.asin || '',
    isEditorPick: p.isEditorPick,
    badge: p.badge,
    isPublished: p.isPublished,
    amazonRating: p.amazonRating,
    amazonReviewCount: p.amazonReviewCount,
    currentPrice: p.currentPrice,
    previousPrice: p.previousPrice,
    mrp: p.mrp,
    lowestInDays: p.lowestInDays,
    affiliateUrl: p.affiliateUrl,
    flipkartPrice: p.flipkartPrice,
    flipkartUrl: p.flipkartUrl,
    specs: JSON.stringify(p.specs),
    score: JSON.stringify(p.score),
    pros: JSON.stringify(p.pros),
    cons: JSON.stringify(p.cons),
    verdict: p.verdict,
    bestFor: p.bestFor,
    goodFit: JSON.stringify(p.goodFit),
    skipIf: JSON.stringify(p.skipIf),
    careTips: JSON.stringify(p.careTips),
    faqs: JSON.stringify(p.faqs),
    images: JSON.stringify(p.images),
    details: p.details,
    warranty: p.warranty,
  };
}

export function productFromSeed(s: SeedProduct): ProductRecord {
  return {
    badge: '',
    isPublished: true,
    flipkartPrice: null,
    flipkartUrl: '',
    bestFor: '',
    goodFit: [],
    skipIf: [],
    careTips: [],
    faqs: [],
    images: [],
    details: '',
    warranty: s.specs.Warranty || '',
    ...s,
  };
}

export function categoryFromRow(r: CategoryRow): CategoryRecord {
  return {
    id: Number(r.id),
    slug: r.slug,
    name: r.name,
    groupName: r.groupName,
    startingPrice: Number(r.startingPrice),
    pageTitle: r.pageTitle || '',
    shortDescription: r.shortDescription || '',
    intro: r.intro || '',
    faqs: parseJson(r.faqs, []),
    seoTitle: r.seoTitle || '',
    seoDescription: r.seoDescription || '',
    sortOrder: Number(r.sortOrder || 0),
    image: r.image || '',
    icon: r.icon || '',
    iconSvg: r.iconSvg || '',
  };
}

export function categoryFromSeed(
  c: { slug: string; name: string; groupName: string; startingPrice: number },
  i: number
): CategoryRecord {
  return { ...c, pageTitle: '', shortDescription: '', intro: '', faqs: [], seoTitle: '', seoDescription: '', sortOrder: i, image: '', icon: '', iconSvg: '' };
}

export function postFromRow(r: PostRow): PostRecord {
  return {
    id: Number(r.id),
    slug: r.slug,
    title: r.title,
    excerpt: r.excerpt || '',
    content: r.content || '',
    categorySlug: r.categorySlug || '',
    coverImage: r.coverImage || '',
    isPublished: Boolean(r.isPublished),
    featured: Boolean(r.featured),
    publishedAt: iso(r.publishedAt),
    updatedAt: iso(r.updatedAt),
    seoTitle: r.seoTitle || '',
    seoDescription: r.seoDescription || '',
  };
}

export function pageFromRow(r: PageRow): PageRecord {
  return {
    id: Number(r.id),
    slug: r.slug,
    title: r.title,
    content: r.content || '',
    seoDescription: r.seoDescription || '',
    inFooter: Boolean(r.inFooter),
    sortOrder: Number(r.sortOrder || 0),
  };
}

// Empty product used to pre-fill the "new product" form (e.g. after an Amazon import).
export function blankProduct(): ProductRecord {
  return {
    slug: '', categorySlug: '', categoryName: '', brand: '', title: '', asin: null,
    isEditorPick: false, badge: '', isPublished: true, amazonRating: '4.3', amazonReviewCount: 100,
    currentPrice: 0, previousPrice: 0, mrp: 0, lowestInDays: 0, affiliateUrl: '',
    flipkartPrice: null, flipkartUrl: '', specs: {},
    score: { performance: 90, build: 88, features: 88, service: 90, value: 90, totalScore: 0 },
    pros: [], cons: [], verdict: '', bestFor: '', goodFit: [], skipIf: [], careTips: [], faqs: [],
    images: [], details: '', warranty: '',
  };
}
