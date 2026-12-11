import type { ProductScore } from './scoring';

export type { ProductScore };

export interface Faq {
  q: string;
  a: string;
}

export interface ProductRecord {
  id?: number;
  slug: string;
  categorySlug: string;
  categoryName: string;
  brand: string;
  title: string;
  asin: string | null;
  isEditorPick: boolean;
  badge: string; // '', 'Best Overall', 'Best Value', 'Budget Pick', 'Premium Pick'
  isPublished: boolean;
  amazonRating: string;
  amazonReviewCount: number;
  currentPrice: number;
  previousPrice: number;
  mrp: number;
  lowestInDays: number;
  affiliateUrl: string;
  flipkartPrice: number | null;
  flipkartUrl: string;
  specs: Record<string, string>;
  score: ProductScore;
  pros: string[];
  cons: string[];
  verdict: string;
  bestFor: string;
  goodFit: string[];
  skipIf: string[];
  careTips: string[];
  faqs: Faq[];
  images: string[];
  details: string; // markdown
  warranty: string;
  updatedAt?: string;
  // computed from price history (not stored)
  weekAgoPrice?: number;
}

export type ProductInput = Omit<ProductRecord, 'id' | 'updatedAt' | 'weekAgoPrice'>;

export interface CategoryRecord {
  id?: number;
  slug: string;
  name: string;
  groupName: string;
  startingPrice: number;
  pageTitle: string;
  shortDescription: string;
  intro: string;
  faqs: Faq[];
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  image: string;
  icon: string;
  iconSvg: string;
}

export interface PostRecord {
  id?: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  categorySlug: string;
  coverImage: string;
  isPublished: boolean;
  featured: boolean;
  publishedAt: string;
  updatedAt: string;
  seoTitle: string;
  seoDescription: string;
}

export interface PageRecord {
  id?: number;
  slug: string;
  title: string;
  content: string;
  seoDescription: string;
  inFooter: boolean;
  sortOrder: number;
}

export interface MediaItem {
  id: number;
  name: string; // original file name
  title: string;
  alt: string;
  slug: string; // SEO file name without extension
  mime: string;
  size: number;
  url: string; // /media/12/seo-file-name.webp
  createdAt: string;
}
