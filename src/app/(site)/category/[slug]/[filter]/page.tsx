import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllCategories, getProductsByCategory } from '@/lib/data';
import { inr } from '@/lib/format';
import { CategoryListing } from '@/components/CategoryListing';

export const dynamic = 'force-dynamic';

function parseBudget(filter: string): number | null {
  const m = filter.match(/^under-(\d{3,7})$/);
  return m ? Number(m[1]) : null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; filter: string }>;
}): Promise<Metadata> {
  const { slug, filter } = await params;
  const budget = parseBudget(filter);
  const cat = (await getAllCategories()).find((c) => c.slug === slug);
  if (!cat || !budget) return {};
  return {
    title: `Best ${cat.name} under ${inr(budget)} in India (${new Date().getFullYear()})`,
    description: `The best ${cat.name.toLowerCase()} you can buy in India for under ${inr(budget)}, scored for Indian homes.`,
    alternates: { canonical: `/category/${slug}/${filter}` },
  };
}

export default async function BudgetPage({ params }: { params: Promise<{ slug: string; filter: string }> }) {
  const { slug, filter } = await params;
  const budget = parseBudget(filter);
  const category = (await getAllCategories()).find((c) => c.slug === slug);
  if (!category || !budget) notFound();

  const products = (await getProductsByCategory(slug)).filter((p) => p.currentPrice <= budget);

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/category/${slug}`} className="text-xs font-medium text-slate-500 hover:text-slate-900">← All {category.name}</Link>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Best {category.name} under {inr(budget)} in India
        </h1>
        <p className="mt-1 text-sm text-slate-600">{products.length} models at or below {inr(budget)} on Amazon today.</p>
      </div>
      {products.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No models under {inr(budget)} right now. <Link href={`/category/${slug}`} className="font-semibold text-amber-700 underline">See all {category.name}</Link>
        </div>
      ) : (
        <CategoryListing products={products} />
      )}
    </div>
  );
}
