'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ProductRecord } from '@/lib/types';
import { inr, pctOff } from '@/lib/format';

type Sort = 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'score';

function niceBreaks(prices: number[]): number[] {
  if (prices.length < 6) return [];
  const sorted = [...prices].sort((a, b) => a - b);
  const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))];
  const round = (v: number) => {
    const step = v < 5000 ? 250 : v < 20000 ? 500 : v < 60000 ? 1000 : 5000;
    return Math.round(v / step) * step;
  };
  const raw = [at(0.25), at(0.5), at(0.75)].map(round);
  return [...new Set(raw)].filter((v) => v > sorted[0] && v <= sorted[sorted.length - 1]).sort((a, b) => a - b);
}

export function CategoryListing({ products }: { products: ProductRecord[] }) {
  const [sort, setSort] = useState<Sort>('recommended');
  const [brands, setBrands] = useState<string[]>([]);
  const [bucket, setBucket] = useState(-1);
  const [minRating, setMinRating] = useState(0);
  const [compare, setCompare] = useState<string[]>([]);

  const buckets = useMemo(() => {
    const edges = [0, ...niceBreaks(products.map((p) => p.currentPrice)), Infinity];
    return edges.slice(0, -1).map((lo, i) => {
      const hi = edges[i + 1];
      const label = i === 0 ? `Under ${inr(hi)}` : hi === Infinity ? `${inr(lo)} and above` : `${inr(lo)} – ${inr(hi)}`;
      return { lo, hi, label, count: products.filter((p) => p.currentPrice >= lo && p.currentPrice < hi).length };
    });
  }, [products]);

  const brandCounts = useMemo(() => {
    const m = new Map<string, number>();
    products.forEach((p) => m.set(p.brand, (m.get(p.brand) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [products]);

  const list = useMemo(() => {
    const out = products.filter((p) => {
      if (brands.length && !brands.includes(p.brand)) return false;
      if (bucket >= 0 && buckets[bucket] && !(p.currentPrice >= buckets[bucket].lo && p.currentPrice < buckets[bucket].hi)) return false;
      if (minRating && parseFloat(p.amazonRating) < minRating) return false;
      return true;
    });
    const rank = (p: ProductRecord) => (p.badge ? 1000 : 0) + (p.isEditorPick ? 500 : 0) + p.score.totalScore;
    out.sort((a, b) => {
      switch (sort) {
        case 'price-asc': return a.currentPrice - b.currentPrice;
        case 'price-desc': return b.currentPrice - a.currentPrice;
        case 'rating': return parseFloat(b.amazonRating) - parseFloat(a.amazonRating) || b.amazonReviewCount - a.amazonReviewCount;
        case 'score': return b.score.totalScore - a.score.totalScore;
        default: return rank(b) - rank(a);
      }
    });
    return out;
  }, [products, brands, bucket, minRating, sort, buckets]);

  const toggleBrand = (b: string) => setBrands((cur) => (cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b]));
  const toggleCompare = (slug: string) =>
    setCompare((cur) => (cur.includes(slug) ? cur.filter((x) => x !== slug) : cur.length < 4 ? [...cur, slug] : cur));
  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs font-medium transition cursor-pointer ${
      active ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
    }`;

  return (
    <div className="space-y-5">
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Showing <b>{list.length}</b> of {products.length}
          </p>
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            Sort by
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs">
              <option value="recommended">Recommended</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="rating">Highest rated</option>
              <option value="score">Indian Kitchen Score</option>
            </select>
          </label>
        </div>
        {buckets.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-14 text-[11px] font-bold uppercase text-slate-500">Price</span>
            <button className={chip(bucket === -1)} onClick={() => setBucket(-1)}>All</button>
            {buckets.map((b, i) => (
              <button key={b.label} className={chip(bucket === i)} onClick={() => setBucket(bucket === i ? -1 : i)}>
                {b.label} <span className="opacity-60">{b.count}</span>
              </button>
            ))}
          </div>
        )}
        {brandCounts.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-14 text-[11px] font-bold uppercase text-slate-500">Brand</span>
            {brandCounts.map(([b, n]) => (
              <button key={b} className={chip(brands.includes(b))} onClick={() => toggleBrand(b)}>
                {b} <span className="opacity-60">{n}</span>
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-14 text-[11px] font-bold uppercase text-slate-500">Rating</span>
          {[0, 4.2, 4.4, 4.5].map((r) => (
            <button key={r} className={chip(minRating === r)} onClick={() => setMinRating(r)}>
              {r === 0 ? 'Any' : `${r}★ and up`}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No models match these filters.
        </div>
      ) : (
        <div className="space-y-4">
          {list.map((p) => {
            const off = pctOff(p.mrp, p.currentPrice);
            return (
              <article key={p.slug} className="grid grid-cols-[96px_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4 md:flex md:items-center md:gap-5 md:p-5">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-white md:h-36 md:w-36">
                  {p.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.images[0]} alt={p.title} loading="lazy" className="h-full w-full object-contain" />
                  ) : (
                    <span className="text-[11px] text-slate-400">No image</span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {p.badge && <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">{p.badge}</span>}
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">Score {p.score.totalScore}/100</span>
                    <span className="text-xs text-slate-500">★ {p.amazonRating} ({p.amazonReviewCount.toLocaleString('en-IN')})</span>
                  </div>
                  <Link href={`/${p.categorySlug}/${p.slug}`} className="block text-lg font-bold text-slate-900 hover:text-amber-700">
                    {p.title}
                  </Link>
                  {p.bestFor && <p className="text-sm text-slate-600"><b>Best for:</b> {p.bestFor}</p>}
                  <div className="flex flex-wrap gap-1.5">
                    {Object.entries(p.specs).slice(0, 4).map(([k, v]) => (
                      <span key={k} className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700">
                        <b>{k}:</b> {v}
                      </span>
                    ))}
                  </div>
                  <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-600">
                    <input type="checkbox" checked={compare.includes(p.slug)} onChange={() => toggleCompare(p.slug)} className="h-4 w-4" />
                    Compare
                  </label>
                </div>
                <div className="col-span-2 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 md:block md:shrink-0 md:space-y-1.5 md:border-0 md:pt-0 md:text-right">
                  <div>
                    <p className="text-xl font-extrabold text-slate-900 md:text-2xl">{inr(p.currentPrice)}</p>
                    {off > 0 && (
                      <p className="text-xs text-slate-400">
                        <span className="line-through">{inr(p.mrp)}</span> <span className="font-bold text-emerald-700">{off}% off</span>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-1 md:mt-1.5 md:items-end">
                    <a href={p.affiliateUrl} target="_blank" rel="nofollow sponsored noopener" className="inline-block rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 transition hover:bg-amber-300 md:px-5 md:py-2.5">
                      Buy on Amazon
                    </a>
                    <Link href={`/${p.categorySlug}/${p.slug}`} className="text-xs font-semibold text-slate-600 hover:underline">Read review →</Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {compare.length >= 2 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 p-3 backdrop-blur-xs">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-800">{compare.length} selected (max 4)</p>
            <div className="flex gap-2">
              <button onClick={() => setCompare([])} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer">Clear</button>
              <Link href={`/compare?models=${compare.join(',')}`} className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white">
                Compare now →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
