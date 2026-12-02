import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getAllCategories, getProductBySlug } from '@/lib/data';
import { BudgetView, budgetMetadata, parseBudget } from '@/components/views/BudgetView';
import { ProductView, productMetadata } from '@/components/views/ProductView';

export const dynamic = 'force-dynamic';

// /mixer-grinders/under-3000        → budget page
// /mixer-grinders/sujata-dynamix…   → product page
export async function generateMetadata({ params }: { params: Promise<{ slug: string; sub: string }> }): Promise<Metadata> {
  const { slug, sub } = await params;
  if (parseBudget(sub) !== null) return budgetMetadata(slug, sub);
  const product = await getProductBySlug(sub);
  if (!product || product.categorySlug !== slug) return {};
  return productMetadata(sub);
}

export default async function CategorySubPage({ params }: { params: Promise<{ slug: string; sub: string }> }) {
  const { slug, sub } = await params;

  if (parseBudget(sub) !== null) {
    const cats = await getAllCategories();
    if (!cats.some((c) => c.slug === slug)) notFound();
    return <BudgetView slug={slug} filter={sub} />;
  }

  const product = await getProductBySlug(sub);
  if (!product) notFound();
  // wrong or old category in the URL → send to the right address (keeps SEO value)
  if (product.categorySlug !== slug) permanentRedirect(`/${product.categorySlug}/${product.slug}`);
  return <ProductView slug={sub} />;
}
