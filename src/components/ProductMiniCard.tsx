import Link from 'next/link';
import type { ProductRecord } from '@/lib/types';
import { inr, pctOff } from '@/lib/format';

export function ProductMiniCard({ p }: { p: ProductRecord }) {
  const off = pctOff(p.mrp, p.currentPrice);
  return (
    <div className="my-6 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 not-prose sm:flex-row sm:items-center">
      {p.images[0] && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={p.images[0]} alt={p.title} className="h-24 w-24 shrink-0 rounded-lg border border-slate-100 object-contain" style={{ margin: 0 }} />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
          {p.badge || p.categoryName} · Score {p.score.totalScore}/100
        </p>
        <Link href={`/${p.categorySlug}/${p.slug}`} className="block text-base font-bold text-slate-900 hover:text-amber-700" style={{ textDecoration: 'none', color: '#0f172a' }}>
          {p.title}
        </Link>
        {p.bestFor && <p className="text-xs text-slate-600">Best for: {p.bestFor}</p>}
      </div>
      <div className="shrink-0 sm:text-right">
        <p className="text-xl font-extrabold text-slate-900">{inr(p.currentPrice)}</p>
        {off > 0 && <p className="text-[11px] text-slate-400 line-through">{inr(p.mrp)}</p>}
        <a
          href={p.affiliateUrl}
          target="_blank"
          rel="nofollow sponsored noopener"
          className="mt-1 inline-block rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
          style={{ textDecoration: 'none', color: '#020617' }}
        >
          Buy on Amazon
        </a>
      </div>
    </div>
  );
}
