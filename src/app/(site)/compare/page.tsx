import { Suspense } from 'react';
import { getAllProducts } from '@/lib/data';
import { CompareClient } from '@/components/CompareClient';
import { Breadcrumb } from '@/components/Breadcrumb';

export const dynamic = 'force-dynamic';

export default async function ComparePage() {
  const products = await getAllProducts();

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Compare' }]} />
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">Compare appliances side by side</h1>
        <p className="mt-1 text-sm text-slate-600">Add up to 4 products to compare scores, prices and specs.</p>
      </div>
      <Suspense fallback={<div className="p-6 text-sm text-slate-500">Loading comparator…</div>}>
        <CompareClient products={products} />
      </Suspense>
    </div>
  );
}
