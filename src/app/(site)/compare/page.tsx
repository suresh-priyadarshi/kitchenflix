import { Suspense } from 'react';
import { getAllProducts } from '@/lib/data';
import { CompareClient } from '@/components/CompareClient';

export const dynamic = 'force-dynamic';

export default async function ComparePage() {
  const products = await getAllProducts();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Compare Appliances Side-by-Side</h1>
        <p className="mt-1 text-sm text-slate-600">
          Select up to 4 models to compare Indian Kitchen Scores, specs, and live prices.
        </p>
      </div>
      <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading comparator…</div>}>
        <CompareClient products={products} />
      </Suspense>
    </div>
  );
}
