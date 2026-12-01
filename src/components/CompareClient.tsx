'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import type { ProductRecord } from '@/lib/data';

export function CompareClient({ products }: { products: ProductRecord[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedSlugs = (searchParams.get('models') || '')
    .split(',')
    .filter(Boolean);

  const activeProducts =
    selectedSlugs.length > 0
      ? products.filter((p) => selectedSlugs.includes(p.slug))
      : products.slice(0, 3);

  const toggleProduct = (slug: string) => {
    const current = new Set(activeProducts.map((p) => p.slug));
    if (current.has(slug)) {
      if (current.size <= 1) return;
      current.delete(slug);
    } else if (current.size < 4) {
      current.add(slug);
    }
    router.replace(`/compare?models=${Array.from(current).join(',')}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {products.map((p) => {
          const isSelected = activeProducts.some((a) => a.slug === p.slug);
          return (
            <button
              key={p.slug}
              onClick={() => toggleProduct(p.slug)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium border transition ${
                isSelected
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
              }`}
            >
              {isSelected ? '✓ ' : '+ '}
              {p.brand} — {p.categoryName}
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className="p-4 font-semibold text-slate-600">Metric</th>
              {activeProducts.map((p) => (
                <th key={p.slug} className="p-4 font-bold text-slate-900 min-w-[220px]">
                  {p.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="p-4 font-medium text-slate-600">Live Price</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4 font-bold text-lg text-slate-900">
                  ₹{p.currentPrice.toLocaleString('en-IN')}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-slate-600">Indian Kitchen Score™</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4">
                  <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                    {p.score.totalScore} / 100
                  </span>
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-slate-600">Indian Cooking Fit (35%)</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4 text-slate-800">{p.score.indianCookingFit}/100</td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-slate-600">Service & Warranty (15%)</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4 text-slate-800">{p.score.serviceWarranty}/100</td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-slate-600">Amazon Rating</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4 text-slate-800">
                  ★ {p.amazonRating} ({p.amazonReviewCount.toLocaleString('en-IN')} reviews)
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-slate-600">Buy Link</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4">
                  <a
                    href={p.affiliateUrl}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                    className="inline-block rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition"
                  >
                    Check on Amazon →
                  </a>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
