import type { Metadata } from 'next';
import { Suspense } from 'react';
import { getAllProducts } from '@/lib/data';
import { CompareClient } from '@/components/CompareClient';
import { socialMetadata } from '@/lib/seo-metadata';

export const dynamic = 'force-dynamic';

// Treat model selections as states of the comparator, not separate indexable pages.
export async function generateMetadata(): Promise<Metadata> {
  const title = 'Compare Appliances Side by Side in India';
  const description = 'Compare up to four appliance models side by side by score, specifications, and listed Amazon and Flipkart prices.';
  return {
    title,
    description,
    alternates: { canonical: '/compare' },
    ...await socialMetadata({ title, description, path: '/compare' }),
  };
}

export default async function ComparePage() {
  const products = await getAllProducts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Compare Appliances Side-by-Side</h1>
        <p className="mt-1 text-sm text-slate-600">
          Select up to 4 models to compare scores, specs, and live prices.
        </p>
      </div>
      <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading comparator…</div>}>
        <CompareClient products={products} />
      </Suspense>
    </div>
  );
}
