'use client';

import { useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SCORE_FACTORS, SCORE_NAME } from '@/lib/scoring';
import type { ProductRecord } from '@/lib/data';

const MAX_SELECTED = 4;
const SHOW = 10; // how many product buttons are shown at a time

export function CompareClient({ products }: { products: ProductRecord[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectedSlugs = (searchParams.get('models') || '').split(',').filter(Boolean);

  // most popular first: badges and our picks, then score and number of Amazon reviews
  const popular = useMemo(() => {
    const rank = (p: ProductRecord) =>
      (p.badge ? 1000 : 0) + (p.isEditorPick ? 500 : 0) + p.score.totalScore + Math.min(50, p.amazonReviewCount / 10000);
    return [...products].sort((a, b) => rank(b) - rank(a));
  }, [products]);

  const activeProducts =
    selectedSlugs.length > 0 ? products.filter((p) => selectedSlugs.includes(p.slug)) : popular.slice(0, 3);

  const toggleProduct = (slug: string) => {
    const current = new Set(activeProducts.map((p) => p.slug));
    if (current.has(slug)) {
      if (current.size <= 1) return;
      current.delete(slug);
    } else if (current.size < MAX_SELECTED) {
      current.add(slug);
    }
    router.replace(`/compare?models=${Array.from(current).join(',')}`, { scroll: false });
  };

  // ---------- search + category filter for the product buttons
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [all, setAll] = useState(false);

  const categories = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => m.set(p.categorySlug, p.categoryName));
    return [...m.entries()].map(([slug, name]) => ({ slug, name }));
  }, [products]);

  const needle = q.toLowerCase().trim();
  const matches = popular.filter(
    (p) =>
      (!cat || p.categorySlug === cat) &&
      (!needle || p.title.toLowerCase().includes(needle) || p.brand.toLowerCase().includes(needle) || p.categoryName.toLowerCase().includes(needle))
  );
  const picked = matches.filter((p) => activeProducts.some((a) => a.slug === p.slug));
  const others = matches.filter((p) => !activeProducts.some((a) => a.slug === p.slug));
  const room = Math.max(0, (all ? others.length : SHOW) - picked.length);
  const visible = [...picked, ...others.slice(0, all ? others.length : room)];
  const hiddenCount = matches.length - visible.length;

  // every spec name used by the chosen products
  const specKeys = useMemo(() => {
    const keys: string[] = [];
    activeProducts.forEach((p) => Object.keys(p.specs).forEach((k) => !keys.includes(k) && keys.push(k)));
    return keys;
  }, [activeProducts]);

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setAll(false);
            }}
            placeholder="Search a product or brand…"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900 sm:max-w-sm"
          />
          <div className="kf-noscroll -mx-1 flex gap-2 overflow-x-auto px-1">
            {[{ slug: '', name: 'All categories' }, ...categories].map((c) => (
              <button
                key={c.slug || 'all'}
                onClick={() => {
                  setCat(c.slug);
                  setAll(false);
                }}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  cat === c.slug ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {visible.map((p) => {
            const isSelected = activeProducts.some((a) => a.slug === p.slug);
            return (
              <button
                key={p.slug}
                onClick={() => toggleProduct(p.slug)}
                title={p.title}
                className={`max-w-[280px] truncate rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  isSelected ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                {isSelected ? '✓ ' : '+ '}
                {p.brand} — {p.title.replace(new RegExp('^' + p.brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*', 'i'), '')}
              </button>
            );
          })}
          {visible.length === 0 && <p className="py-2 text-sm text-slate-500">No products found.</p>}
        </div>

        {hiddenCount > 0 && (
          <button onClick={() => setAll(true)} className="text-xs font-bold text-amber-700 hover:underline cursor-pointer">
            Show {hiddenCount} more
          </button>
        )}
        {all && others.length > SHOW && (
          <button onClick={() => setAll(false)} className="text-xs font-bold text-slate-500 hover:underline cursor-pointer">
            Show fewer
          </button>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className="p-4 font-semibold text-slate-600">Metric</th>
              {activeProducts.map((p) => (
                <th key={p.slug} className="min-w-[220px] p-4 font-bold text-slate-900">
                  {p.title}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="p-4 font-medium text-slate-600">Live Price</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4 text-lg font-bold text-slate-900">
                  ₹{p.currentPrice.toLocaleString('en-IN')}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-medium text-slate-600">{SCORE_NAME}</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4">
                  <span className="rounded-md bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">{p.score.totalScore} / 100</span>
                </td>
              ))}
            </tr>
            {SCORE_FACTORS.map((f) => (
              <tr key={f.key}>
                <td className="p-4 font-medium text-slate-600">{f.label} ({f.weight}%)</td>
                {activeProducts.map((p) => (
                  <td key={p.slug} className="p-4 text-slate-800">{p.score[f.key]}/100</td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="p-4 font-medium text-slate-600">Amazon Rating</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4 text-slate-800">
                  ★ {p.amazonRating} ({p.amazonReviewCount.toLocaleString('en-IN')} reviews)
                </td>
              ))}
            </tr>
            {specKeys.map((k) => (
              <tr key={k}>
                <td className="p-4 font-medium text-slate-600">{k}</td>
                {activeProducts.map((p) => (
                  <td key={p.slug} className="p-4 text-slate-800">{p.specs[k] || '—'}</td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="p-4 font-medium text-slate-600">Buy Link</td>
              {activeProducts.map((p) => (
                <td key={p.slug} className="p-4">
                  <a
                    href={p.affiliateUrl}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                    className="inline-block rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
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
