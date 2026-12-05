'use client';

import { useEffect, useState, useMemo } from 'react';
import { SCORE_NAME } from '@/lib/scoring';
import Fuse from 'fuse.js';
import Link from 'next/link';
import { Search, X, ArrowUpRight } from 'lucide-react';
import type { ProductRecord } from '@/lib/data';

export function SearchModal({ products }: { products: ProductRecord[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const fuse = useMemo(
    () =>
      new Fuse(products, {
        keys: ['title', 'brand', 'categoryName', 'verdict'],
        threshold: 0.35,
      }),
    [products]
  );

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return products.slice(0, 5);

    const budgetMatch = trimmed.match(/under\s*₹?\s*(\d+)/i);
    if (budgetMatch) {
      const maxPrice = Number(budgetMatch[1]);
      const keyword = trimmed.replace(budgetMatch[0], '').trim();
      const underBudget = products.filter((p) => p.currentPrice <= maxPrice);
      if (!keyword) return underBudget;
      return new Fuse(underBudget, {
        keys: ['title', 'brand', 'categoryName'],
        threshold: 0.4,
      })
        .search(keyword)
        .map((r) => r.item);
    }

    return fuse.search(trimmed).map((r) => r.item);
  }, [query, products, fuse]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Search"
        className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-sm text-slate-600 transition hover:border-slate-300 hover:bg-white md:px-3 md:py-1.5"
      >
        <Search className="h-5 w-5 text-slate-600 md:h-4 md:w-4 md:text-slate-400" />
        <span className="hidden md:inline">Search products or budget…</span>
        <kbd className="ml-2 hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-medium text-slate-500 md:inline">
          Ctrl K
        </kbd>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/50 p-4 pt-20 backdrop-blur-xs">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200">
            <div className="flex items-center border-b border-slate-100 px-4 py-3">
              <Search className="h-5 w-5 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder='Try "mixer under 3000", "Philips", or "air fryer"...'
                className="w-full px-3 text-sm text-slate-900 outline-none"
              />
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
              {results.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">No matching appliances found.</p>
              ) : (
                results.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/${item.categorySlug}/${item.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-center justify-between p-4 hover:bg-slate-50 transition"
                  >
                    <div>
                      <span className="text-xs font-medium text-amber-700">{item.categoryName}</span>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">
                        {SCORE_NAME}: <strong className="text-emerald-700">{item.score.totalScore}/100</strong> · ★ {item.amazonRating}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-slate-900">₹{item.currentPrice.toLocaleString('en-IN')}</p>
                      <span className="inline-flex items-center text-xs text-slate-500">
                        View <ArrowUpRight className="h-3 w-3 ml-0.5" />
                      </span>
                    </div>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
