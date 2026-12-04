import Link from 'next/link';
import type { ProductRecord } from '@/lib/types';
import { inr, pctOff } from '@/lib/format';

// Inline product box used inside blog posts / pages via [[product:slug]].
export function ProductMiniCard({ p }: { p: ProductRecord }) {
  const off = pctOff(p.mrp, p.currentPrice);
  const tag = p.badge || (p.isEditorPick ? 'Our pick' : '');
  const href = `/${p.categorySlug}/${p.slug}`;

  return (
    <div className="relative my-8 rounded-2xl border border-slate-200 bg-white p-3.5 text-slate-900 shadow-xs sm:p-4">
      {tag && (
        <span className="absolute -top-3 left-3 rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold leading-none text-slate-950 shadow-sm">
          ★ {tag}
        </span>
      )}

      <div className="flex gap-3.5">
        <Link
          href={href}
          className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white sm:h-28 sm:w-28"
        >
          {p.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.images[0]} alt={p.title} loading="lazy" className="h-full w-full object-contain p-1" />
          ) : (
            <span className="text-xs text-slate-400">No image</span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-500">
            <span>{p.brand}</span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-extrabold text-emerald-700">Score {p.score.totalScore}</span>
            <span>★ {p.amazonRating}</span>
          </p>
          <Link href={href} className="mt-1 line-clamp-2 block text-base font-bold leading-snug text-slate-900 hover:text-amber-700">
            {p.title}
          </Link>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-2xl font-black leading-none text-slate-900">{inr(p.currentPrice)}</span>
            {off > 0 && (
              <>
                <span className="text-sm text-slate-400 line-through">{inr(p.mrp)}</span>
                <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-xs font-extrabold leading-none text-white">{off}% OFF</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <a
          href={p.affiliateUrl}
          target="_blank"
          rel="nofollow sponsored noopener"
          className="rounded-lg bg-amber-400 px-3 py-2.5 text-center text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
        >
          Buy on Amazon
        </a>
        <Link
          href={href}
          className="rounded-lg border-2 border-slate-800 bg-transparent px-3 py-2.5 text-center text-sm font-bold text-slate-800 transition hover:bg-slate-100"
        >
          View details
        </Link>
      </div>
    </div>
  );
}
