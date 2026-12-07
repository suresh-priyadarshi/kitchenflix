'use client';

import { useMemo, useState } from 'react';
import { priceChange } from '@/lib/price-change';
import Link from 'next/link';
import type { ProductRecord } from '@/lib/types';
import { inr, pctOff } from '@/lib/format';
import { SCORE_NAME } from '@/lib/scoring';

type Sort = 'recommended' | 'price-asc' | 'price-desc' | 'rating' | 'score' | 'discount';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recommended', label: 'Recommended' },
  { value: 'score', label: SCORE_NAME },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'rating', label: 'Highest rated' },
  { value: 'discount', label: 'Biggest discount' },
];

const RATINGS = [0, 4.2, 4.4, 4.5];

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

const Stars = ({ rating }: { rating: number }) => {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span
      aria-hidden="true"
      className="text-sm tracking-tight"
      style={{ background: `linear-gradient(90deg,#f59e0b ${pct}%,#e2e8f0 ${pct}%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}
    >
      ★★★★★
    </span>
  );
};

export function CategoryListing({ products }: { products: ProductRecord[] }) {
  const [sort, setSort] = useState<Sort>('recommended');
  const [brands, setBrands] = useState<string[]>([]);
  const [bucket, setBucket] = useState(-1);
  const [minRating, setMinRating] = useState(0);
  const [deals, setDeals] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [sheet, setSheet] = useState(false);

  const buckets = useMemo(() => {
    const edges = [0, ...niceBreaks(products.map((p) => p.currentPrice)), Infinity];
    return edges.slice(0, -1).map((lo, i) => {
      const hi = edges[i + 1];
      const label = i === 0 ? `Under ${inr(hi)}` : hi === Infinity ? `${inr(lo)} & above` : `${inr(lo)} – ${inr(hi)}`;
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
      if (deals && pctOff(p.mrp, p.currentPrice) < 10) return false;
      return true;
    });
    const rank = (p: ProductRecord) => (p.badge ? 1000 : 0) + (p.isEditorPick ? 500 : 0) + p.score.totalScore;
    out.sort((a, b) => {
      switch (sort) {
        case 'price-asc': return a.currentPrice - b.currentPrice;
        case 'price-desc': return b.currentPrice - a.currentPrice;
        case 'rating': return parseFloat(b.amazonRating) - parseFloat(a.amazonRating) || b.amazonReviewCount - a.amazonReviewCount;
        case 'score': return b.score.totalScore - a.score.totalScore;
        case 'discount': return pctOff(b.mrp, b.currentPrice) - pctOff(a.mrp, a.currentPrice);
        default: return rank(b) - rank(a);
      }
    });
    return out;
  }, [products, brands, bucket, minRating, deals, sort, buckets]);

  const toggleBrand = (b: string) => setBrands((cur) => (cur.includes(b) ? cur.filter((x) => x !== b) : [...cur, b]));
  const toggleCompare = (slug: string) =>
    setCompare((cur) => (cur.includes(slug) ? cur.filter((x) => x !== slug) : cur.length < 4 ? [...cur, slug] : cur));

  const activeChips: { label: string; clear: () => void }[] = [
    ...brands.map((b) => ({ label: b, clear: () => toggleBrand(b) })),
    ...(bucket >= 0 && buckets[bucket] ? [{ label: buckets[bucket].label, clear: () => setBucket(-1) }] : []),
    ...(minRating ? [{ label: `${minRating}★ & up`, clear: () => setMinRating(0) }] : []),
    ...(deals ? [{ label: '10%+ off', clear: () => setDeals(false) }] : []),
  ];
  const clearAll = () => {
    setBrands([]);
    setBucket(-1);
    setMinRating(0);
    setDeals(false);
  };

  const heading = 'mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500';
  const row = 'flex cursor-pointer items-center gap-2.5 rounded-md px-1 py-1.5 text-sm text-slate-700 hover:bg-slate-50';

  const filters = (
    <div className="space-y-5">
      <div>
        <p className={heading}>Sort by</p>
        {SORTS.map((o) => (
          <label key={o.value} className={row}>
            <input type="radio" name="sort" checked={sort === o.value} onChange={() => setSort(o.value)} className="h-4 w-4 accent-amber-500" />
            <span className={sort === o.value ? 'font-bold text-slate-900' : ''}>{o.label}</span>
          </label>
        ))}
      </div>

      {buckets.length > 1 && (
        <div className="border-t border-slate-100 pt-4">
          <p className={heading}>Price</p>
          <label className={row}>
            <input type="radio" name="price" checked={bucket === -1} onChange={() => setBucket(-1)} className="h-4 w-4 accent-amber-500" />
            <span className={bucket === -1 ? 'font-bold text-slate-900' : ''}>All prices</span>
          </label>
          {buckets.map((b, i) => (
            <label key={b.label} className={row}>
              <input type="radio" name="price" checked={bucket === i} onChange={() => setBucket(i)} className="h-4 w-4 accent-amber-500" />
              <span className={`flex-1 ${bucket === i ? 'font-bold text-slate-900' : ''}`}>{b.label}</span>
              <span className="text-xs text-slate-400">{b.count}</span>
            </label>
          ))}
        </div>
      )}

      {brandCounts.length > 1 && (
        <div className="border-t border-slate-100 pt-4">
          <p className={heading}>Brand</p>
          <div className="max-h-52 overflow-y-auto pr-1">
            {brandCounts.map(([b, n]) => (
              <label key={b} className={row}>
                <input type="checkbox" checked={brands.includes(b)} onChange={() => toggleBrand(b)} className="h-4 w-4 rounded accent-amber-500" />
                <span className={`flex-1 ${brands.includes(b) ? 'font-bold text-slate-900' : ''}`}>{b}</span>
                <span className="text-xs text-slate-400">{n}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-slate-100 pt-4">
        <p className={heading}>Amazon rating</p>
        {RATINGS.map((r) => (
          <label key={r} className={row}>
            <input type="radio" name="rating" checked={minRating === r} onChange={() => setMinRating(r)} className="h-4 w-4 accent-amber-500" />
            <span className={minRating === r ? 'font-bold text-slate-900' : ''}>{r === 0 ? 'Any rating' : `${r}★ & up`}</span>
          </label>
        ))}
      </div>

      <div className="border-t border-slate-100 pt-4">
        <p className={heading}>Offers</p>
        <label className={row}>
          <input type="checkbox" checked={deals} onChange={(e) => setDeals(e.target.checked)} className="h-4 w-4 rounded accent-amber-500" />
          <span className={deals ? 'font-bold text-slate-900' : ''}>10% or more off MRP</span>
        </label>
      </div>
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[250px_minmax(0,1fr)] lg:items-start lg:gap-6">
      {/* ============ left sidebar (desktop) ============ */}
      <aside className="hidden lg:block">
        <div className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-base font-extrabold text-slate-900">Sort &amp; filter</p>
            {activeChips.length > 0 && (
              <button onClick={clearAll} className="text-xs font-bold text-amber-700 hover:underline cursor-pointer">Clear all</button>
            )}
          </div>
          {filters}
        </div>
      </aside>

      {/* ============ results ============ */}
      <div className="min-w-0 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-600">
            Showing <b className="text-slate-900">{list.length}</b> of {products.length} items
          </p>
          <button
            onClick={() => setSheet(true)}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 lg:hidden cursor-pointer"
          >
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 5h14M6 10h8M9 15h2" />
            </svg>
            Sort &amp; filter{activeChips.length > 0 ? ` (${activeChips.length})` : ''}
          </button>
        </div>

        {activeChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {activeChips.map((c) => (
              <button key={c.label} onClick={c.clear} className="flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white cursor-pointer">
                {c.label} <span aria-hidden="true">✕</span>
              </button>
            ))}
            <button onClick={clearAll} className="text-xs font-bold text-amber-700 hover:underline cursor-pointer">Clear all</button>
          </div>
        )}

        {list.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-base font-bold text-slate-900">No items match these filters</p>
            <button onClick={clearAll} className="mt-3 rounded-lg bg-amber-400 px-4 py-2 text-sm font-bold text-slate-950 cursor-pointer">Clear filters</button>
          </div>
        ) : (
          <div className="space-y-3">
            {list.map((p) => {
              const off = pctOff(p.mrp, p.currentPrice);
              const ch = priceChange(p);
              return (
                <article
                  key={p.slug}
                  className="grid grid-cols-[100px_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-slate-300 hover:shadow-sm sm:grid-cols-[130px_minmax(0,1fr)] md:p-4 xl:grid-cols-[140px_minmax(0,1fr)_190px]"
                >
                  <Link href={`/${p.categorySlug}/${p.slug}`} className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white">
                    {p.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0]} alt={p.title} loading="lazy" className="h-full w-full object-contain p-1.5" />
                    ) : (
                      <span className="text-xs text-slate-400">No image</span>
                    )}
                    <span className="absolute left-1.5 top-1.5 rounded-md bg-emerald-600 px-1.5 py-0.5 text-xs font-extrabold text-white">{p.score.totalScore}</span>
                  </Link>

                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {p.badge && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-extrabold text-amber-800">★ {p.badge}</span>}
                      {ch && ch.pct >= 3 && (
                        <span className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${ch.dir === 'down' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}`}>
                          {ch.dir === 'down' ? '▼ Price drop' : '▲ Price up'} {ch.pct}%
                        </span>
                      )}
                      <span className="text-xs font-semibold text-slate-500">{p.brand}</span>
                    </div>
                    <Link href={`/${p.categorySlug}/${p.slug}`} className="block text-base font-bold leading-snug text-slate-900 hover:text-amber-700">
                      {p.title}
                    </Link>
                    <div className="flex items-center gap-2 text-sm">
                      <Stars rating={parseFloat(p.amazonRating) || 0} />
                      <b className="text-slate-900">{p.amazonRating}</b>
                      <span className="text-slate-500">({p.amazonReviewCount.toLocaleString('en-IN')})</span>
                    </div>
                    <div className="flex flex-nowrap gap-1.5 overflow-hidden">
                      {Object.values(p.specs).filter(Boolean).slice(0, 3).map((v, idx) => (
                        <span key={idx} className="min-w-0 max-w-[9rem] truncate rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {v}
                        </span>
                      ))}
                    </div>
                    {(() => {
                      const on = compare.includes(p.slug);
                      const full = !on && compare.length >= 4;
                      return (
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.slug)}
                          disabled={full}
                          aria-pressed={on}
                          title={full ? 'You can compare up to 4 items' : on ? 'Remove from compare' : 'Add to compare'}
                          className={`mt-0.5 inline-flex w-fit items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${
                            on
                              ? 'border-slate-900 bg-slate-900 text-white cursor-pointer'
                              : full
                                ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                                : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900 hover:bg-slate-50 cursor-pointer'
                          }`}
                        >
                          {on ? (
                            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <path d="M4 10.5l4 4 8-9" />
                            </svg>
                          ) : (
                            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                              <rect x="2.5" y="4" width="6" height="12" rx="1.5" />
                              <rect x="11.5" y="4" width="6" height="12" rx="1.5" />
                            </svg>
                          )}
                          {on ? 'Added to compare' : 'Compare'}
                        </button>
                      );
                    })()}
                  </div>

                  <div className="col-span-2 flex items-center justify-between gap-3 border-t border-slate-100 pt-3 xl:col-span-1 xl:flex-col xl:items-stretch xl:justify-center xl:border-l xl:border-t-0 xl:pl-4 xl:pt-0">
                    <div className="xl:text-right">
                      <p className="text-2xl font-black text-slate-900">{inr(p.currentPrice)}</p>
                      {off > 0 && (
                        <p className="text-sm text-slate-400">
                          <span className="line-through">{inr(p.mrp)}</span> <span className="font-bold text-emerald-700">{off}% off</span>
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1 xl:items-stretch">
                      <a
                        href={p.affiliateUrl}
                        target="_blank"
                        rel="nofollow sponsored noopener"
                        className="rounded-lg bg-amber-400 px-4 py-2.5 text-center text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
                      >
                        Buy on Amazon
                      </a>
                      <Link href={`/${p.categorySlug}/${p.slug}`} className="text-center text-sm font-semibold text-slate-600 hover:underline">
                        Read review →
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ============ mobile sort & filter sheet ============ */}
      {sheet && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Sort and filter">
          <div className="kf-fade absolute inset-0 bg-slate-900/55" onClick={() => setSheet(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88vh] flex-col rounded-t-3xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
              <p className="text-base font-extrabold text-slate-900">Sort &amp; filter</p>
              <button onClick={() => setSheet(false)} aria-label="Close" className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-bold text-slate-700 cursor-pointer">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">{filters}</div>
            <div className="flex gap-3 border-t border-slate-100 p-4">
              <button onClick={clearAll} className="rounded-xl border border-slate-300 px-5 py-3 text-sm font-bold text-slate-700 cursor-pointer">Clear</button>
              <button onClick={() => setSheet(false)} className="flex-1 rounded-xl bg-slate-900 py-3 text-sm font-extrabold text-white cursor-pointer">
                Show {list.length} items
              </button>
            </div>
          </div>
        </div>
      )}

      {compare.length >= 2 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <p className="text-sm font-bold text-slate-800">{compare.length} selected (max 4)</p>
            <div className="flex gap-2">
              <button onClick={() => setCompare([])} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 cursor-pointer">Clear</button>
              <Link href={`/compare?models=${compare.join(',')}`} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white">
                Compare now →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
