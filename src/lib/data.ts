import { db } from '@/db';
import { categories, products } from '@/db/schema';
import { desc, eq } from 'drizzle-orm';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from './seed-data';

export type ProductRecord = {
  id?: number;
  slug: string;
  categorySlug: string;
  categoryName: string;
  brand: string;
  title: string;
  asin: string | null;
  isEditorPick: boolean;
  amazonRating: string;
  amazonReviewCount: number;
  currentPrice: number;
  previousPrice: number;
  mrp: number;
  lowestInDays: number;
  affiliateUrl: string;
  specs: Record<string, string>;
  score: {
    indianCookingFit: number;
    spaceFit: number;
    powerVoltage: number;
    serviceWarranty: number;
    valueForMoney: number;
    totalScore: number;
  };
  pros: string[];
  cons: string[];
  verdict: string;
};

export async function getAllCategories() {
  try {
    if (!process.env.DATABASE_URL) {
      return INITIAL_CATEGORIES.map((c, idx) => ({ id: idx + 1, ...c }));
    }
    const rows = await db.select().from(categories);
    if (rows.length > 0) return rows;
  } catch {
    // Fallback to initial seed data if MySQL is unreachable during build
  }
  return INITIAL_CATEGORIES.map((c, idx) => ({ id: idx + 1, ...c }));
}

export async function getAllProducts(): Promise<ProductRecord[]> {
  try {
    if (!process.env.DATABASE_URL) {
      return INITIAL_PRODUCTS;
    }
    const rows = await db.select().from(products).orderBy(desc(products.id));
    if (rows.length > 0) return rows;
  } catch {
    // Fallback to initial seed data if MySQL is unreachable during build
  }
  return INITIAL_PRODUCTS;
}

export async function getProductsByCategory(categorySlug: string): Promise<ProductRecord[]> {
  const all = await getAllProducts();
  return all.filter((p) => p.categorySlug === categorySlug);
}

export async function getProductBySlug(slug: string): Promise<ProductRecord | undefined> {
  try {
    if (process.env.DATABASE_URL) {
      const rows = await db.select().from(products).where(eq(products.slug, slug)).limit(1);
      if (rows[0]) return rows[0];
    }
  } catch {
    // Fallback
  }
  return INITIAL_PRODUCTS.find((p) => p.slug === slug);
}

export async function getWeeklyPriceDrops(): Promise<ProductRecord[]> {
  const all = await getAllProducts();
  return all
    .filter((p) => p.previousPrice > 0 && (p.previousPrice - p.currentPrice) / p.previousPrice >= 0.03)
    .sort(
      (a, b) =>
        (b.previousPrice - b.currentPrice) / b.previousPrice -
        (a.previousPrice - a.currentPrice) / a.previousPrice
    );
}
