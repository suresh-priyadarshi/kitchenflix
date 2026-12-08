'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { SCORE_FACTORS, SCORE_NAME } from '@/lib/scoring';
import { inr, pctOff } from '@/lib/format';
import type { ProductRecord } from '@/lib/data';

const MAX = 4;
const PAGE = 12;

export function CompareClient({ products }: { products: ProductRecord[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selected = useMemo(() => {
    const slugs = (searchParams.get('models') || '').split(',').filter(Boolean);
    const out: ProductRecord[] = [];
    for (const s of slugs) {
      const p = products.find((x) => x.slug === s);
      if (p && !out.includes(p) && out.length < MAX) out.push(p);
    }
    return out;
  }, [searchParams, products]);

  const go = (list: ProductRecord[]) =>
    router.replace(list.length ? `/compare?models=${list.map((p) => p.slug).join(',')}` : '/compare', { scroll: false });
  const add = (p: ProductRecord) => selected.length < MAX && go([...selected, p]);
  const remove = (slug: string) => go(selected.filter((p) => p.slug !== slug));

  // ---------------- picker (search + category, never the whole catalogue at once)
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [limit, setLimit] = useState(PAGE);

  const categories = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => m.set(p.categorySlug, p.categoryName));
    return [...m.entries()].map(([slug, name]) => ({ slug, name }));
  }, [products]);

  useEffect(() => {
    if (open) {
      setQ('');
      setLimit(PAGE);
      setCat(selected[0]?.categorySlug || ''); // compare like with like by default
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const results = useMemo(() => {
    const needle = q.toLowerCase().trim();
    return products
      .filter((p) => !selected.some((s) => s.slug === p.slug))
      .filter((p) => !cat || p.categorySlug === cat)
      .filter((p) => !needle || p.title.toLowerCase().includes(needle) || p.brand.toLowerCase().includes(needle))
      .sort((a, b) => b.score.totalScore - a.score.totalScore);
  }, [products, selected, cat, q]);

  // ---------------- table helpers
  const specKeys = useMemo(() => {
    const keys: string[] = [];
    selected.forEach((p) => Object.keys(p.specs).forEach((k) => !keys.includes(k) && keys.push(k)));
    return keys;
  }, [selected]);

  const best = (vals: number[], dir: 'max' | 'min') => (dir === 'max' ? Math.max(...vals) : Math.min(...vals));
  const bestCls = 'bg-emerald-50 font-extrabold text-emerald-800';
  const cellBase = 'p-3.5 align-middle';
  const labelCell = 'sticky left-0 z-10 bg-white p-3.5 text-sm font-semibold text-slate-600 shadow-[1px_0_0_#e2e8f0]';

  const rows: { label: string; render: (p: ProductRecord) => React.ReactNode; best?: (p: ProductRecord) => boolean }[] = [];
  if (selected.length > 1) {
    const minPrice = best(selected.map((p) => p.currentPrice), 'min');
    const maxScore = best(selected.map((p) => p.score.totalScore), 'max');
    const maxRating = best(selected.map((p) => parseFloat(p.amazonRating) || 0), 'max');
    rows.push(
      { label: 'Price', render: (p) => <span className="text-lg font-black text-slate-900">{inr(p.currentPrice)}</span>, best: (p) => p.currentPrice === minPrice },
      {
        label: 'Discount',
        render: (p) => (pctOff(p.mrp, p.currentPrice) > 0 ? <span className="font-bold text-emerald-700">{pctOff(p.mrp, p.currentPrice)}% off <span className="font-normal text-slate-400 line-through">{inr(p.mrp)}</span></span> : '—'),
      },
      { label: SCORE_NAME, render: (p) => <span className="font-extrabold">{p.score.totalScore} / 100</span>, best: (p) => p.score.totalScore === maxScore }
    );
    SCORE_FACTORS.forEach((f) => {
      const top = best(selected.map((p) => p.score[f.key]), 'max');
      rows.push({ label: `${f.label} (${f.weight}%)`, render: (p) => `${p.score[f.key]}/100`, best: (p) => p.score[f.key] === top });
    });
    rows.push({
      label: 'Amazon rating',
      render: (p) => `★ ${p.amazonRating} (${p.amazonReviewCount.toLocaleString('en-IN')})`,
      best: (p) => (parseFloat(p.amazonRating) || 0) === maxRating,
    });
    specKeys.forEach((k) => rows.push({ label: k, render: (p) => p.specs[k] || '—' }));
  }

  const slots = Array.from({ length: MAX }, (_, i) => selected[i] ?? null);

  return (
    <div className="space-y-6">
      {/* ---------- chosen products ---------- */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {slots.map((p, i) =>
          p ? (
            <div key={p.slug} className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-3">
              <button
                onClick={() => remove(p.slug)}
                aria-label={`Remove ${p.title}`}
                className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-slate-100 text-sm font-bold text-slate-600 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
              >
                ✕
              </button>
              <Link href={`/${p.categorySlug}/${p.slug}`} className="mx-auto flex h-24 w-24 items-center justify-center">
                {p.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.images[0]} alt={p.title} className="h-full w-full object-contain" />
                ) : (
                  <span className="text-xs text-slate-400">No image</span>
                )}
              </Link>
              <p className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-slate-900">{p.title}</p>
              <p className="mt-auto pt-2 text-base font-black text-slate-900">{inr(p.currentPrice)}</p>
            </div>
          ) : (
            <button
              key={`empty-${i}`}
              onClick={() => setOpen(true)}
              className="flex min-h-[170px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-white/60 p-3 text-slate-500 transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-800 cursor-pointer"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-2xl font-light">+</span>
              <span className="text-sm font-bold">Add product</span>
            </button>
          )
        )}
      </div>

      {selected.length === 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-lg font-extrabold text-slate-900">Pick the products you want to compare</p>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-600">Add 2 to 4 products to see scores, prices and specs side by side.</p>
          <button onClick={() => setOpen(true)} className="mt-4 rounded-xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer">
            + Add product
          </button>
        </div>
      )}

      {selected.length === 1 && (
        <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          Add at least one more product to see the comparison.
        </p>
      )}

      {/* ---------- comparison table ---------- */}
      {selected.length > 1 && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="sticky left-0 z-10 bg-slate-50 p-3.5 text-xs font-extrabold uppercase tracking-wider text-slate-500 shadow-[1px_0_0_#e2e8f0]">Compare</th>
                {selected.map((p) => (
                  <th key={p.slug} className="min-w-[190px] p-3.5 align-top">
                    <Link href={`/${p.categorySlug}/${p.slug}`} className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 hover:text-amber-700">{p.title}</Link>
                    <span className="mt-0.5 block text-xs font-medium text-slate-500">{p.brand}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((r) => (
                <tr key={r.label}>
                  <td className={labelCell}>{r.label}</td>
                  {selected.map((p) => (
                    <td key={p.slug} className={`${cellBase} ${r.best?.(p) ? bestCls : 'text-slate-800'}`}>{r.render(p)}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <td className={labelCell}>Buy</td>
                {selected.map((p) => (
                  <td key={p.slug} className={cellBase}>
                    <a
                      href={p.affiliateUrl}
                      target="_blank"
                      rel="nofollow sponsored noopener"
                      className="inline-block rounded-lg bg-amber-400 px-4 py-2 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
                    >
                      Buy on Amazon
                    </a>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-400">Green marks the best value in each row.</p>
        </div>
      )}

      {/* ---------- picker ---------- */}
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/60 sm:items-center sm:p-4" onClick={() => setOpen(false)}>
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="space-y-3 border-b border-slate-100 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900">Add a product ({selected.length}/{MAX})</h2>
                <button onClick={() => setOpen(false)} className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-bold text-slate-700 cursor-pointer">Done</button>
              </div>
              <input
                value={q}
                onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }}
                autoFocus
                placeholder="Search by name or brand…"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-slate-900"
              />
              <div className="kf-noscroll -mx-1 flex gap-2 overflow-x-auto px-1">
                {[{ slug: '', name: 'All' }, ...categories].map((c) => (
                  <button
                    key={c.slug || 'all'}
                    onClick={() => { setCat(c.slug); setLimit(PAGE); }}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold cursor-pointer ${cat === c.slug ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {results.length === 0 ? (
                <p className="p-8 text-center text-sm text-slate-500">No products found.</p>
              ) : (
                <ul className="space-y-2">
                  {results.slice(0, limit).map((p) => (
                    <li key={p.slug}>
                      <button
                        onClick={() => { add(p); if (selected.length + 1 >= MAX) setOpen(false); }}
                        className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-2.5 text-left transition hover:border-amber-400 hover:bg-amber-50 cursor-pointer"
                      >
                        <span className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg border border-slate-100 bg-white">
                          {p.images[0] ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={p.images[0]} alt="" className="h-full w-full object-contain p-0.5" />
                          ) : (
                            <span className="text-[10px] text-slate-400">No image</span>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 block text-sm font-bold leading-snug text-slate-900">{p.title}</span>
                          <span className="block text-xs text-slate-500">{p.brand} · {p.categoryName}</span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-sm font-black text-slate-900">{inr(p.currentPrice)}</span>
                          <span className="block text-xs font-bold text-emerald-700">{p.score.totalScore}/100</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {results.length > limit && (
                <button onClick={() => setLimit((l) => l + PAGE)} className="mx-auto mt-3 block rounded-lg border border-slate-300 px-5 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
                  Show more ({results.length - limit})
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
