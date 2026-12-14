import type { Metadata } from 'next';
import Link from 'next/link';
import { getBrands, getCategoriesWithStats, getPosts, getWeeklyPriceDrops } from '@/lib/data';
import { getSettings } from '@/lib/settings';
import { fmtDate, inr, readMinutes } from '@/lib/format';
import { WhatsAppBox } from '@/components/WhatsAppBox';
import { categoryIcon } from '@/lib/category-icon';
import { priceChange } from '@/lib/price-change';
import { SCORE_FACTORS, SCORE_NAME } from '@/lib/scoring';
import { CategoryIcon } from '@/components/CategoryIcon';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/' },
};

const FACTORS = SCORE_FACTORS.map((f) => [f.label, `${f.desc} (${f.weight}%)`] as const);

export default async function HomePage() {
  const [s, cats, drops, brands, featured, latest] = await Promise.all([
    getSettings(),
    getCategoriesWithStats(),
    getWeeklyPriceDrops(),
    getBrands(),
    getPosts({ limit: 100 }).then((l) => l.filter((p) => p.featured).slice(0, 6)),
    getPosts({ limit: 6 }),
  ]);
  const guides = featured.length ? featured : latest;
  const listedProducts = cats.reduce((total, category) => total + category.count, 0);

  return (
    <div className="space-y-10 md:space-y-14">
      <section aria-labelledby="home-hero-title" className="relative isolate overflow-hidden rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 via-white to-slate-50 p-4 shadow-sm sm:rounded-[1.75rem] sm:p-8 lg:p-10">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 h-72 w-72 rounded-full bg-amber-200/40 blur-3xl" />
        <div className="relative grid items-center gap-4 sm:gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <div className="mx-auto max-w-2xl text-center lg:text-left">
            {s.hero_badge && (
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-200 bg-white/80 px-2.5 py-1 text-[11px] font-bold text-amber-900 shadow-xs sm:px-3 sm:py-1.5 sm:text-xs">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-amber-500" />
                {s.hero_badge}
              </span>
            )}
            <h1 id="home-hero-title" className="mt-3 text-[1.7rem] font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:mt-5 sm:text-5xl lg:text-6xl">{s.hero_title}</h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600 sm:mt-5 sm:text-lg">{s.hero_subtitle}</p>
            <div className="mt-5 flex flex-col items-center gap-2 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-3 lg:justify-start">
              {s.hero_primary_label && (
                <Link href={s.hero_primary_url || '/compare'} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-center text-sm font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-slate-800 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 sm:min-h-12 sm:w-auto sm:px-5 sm:py-3">
                  {s.hero_primary_label}<span aria-hidden="true" className="text-lg leading-none">→</span>
                </Link>
              )}
              {s.hero_secondary_label && (
                <Link href={s.hero_secondary_url || '/#price-drops'} className="inline-flex min-h-9 w-fit items-center justify-center px-2 py-1 text-center text-xs font-bold text-amber-800 underline decoration-amber-300 underline-offset-4 transition hover:text-amber-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 sm:min-h-12 sm:w-auto sm:rounded-xl sm:border sm:border-slate-300 sm:bg-white/80 sm:px-5 sm:py-3 sm:text-sm sm:text-slate-800 sm:no-underline sm:hover:border-amber-300 sm:hover:bg-white">
                  {s.hero_secondary_label}
                  {s.hero_secondary_url.includes('price-drops') ? ` (${drops.length})` : ''}
                </Link>
              )}
            </div>
            {s.trust_line && (
              <div className="mt-3 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 border-t border-slate-200/80 pt-3 text-[11px] font-medium leading-relaxed text-slate-600 sm:mt-6 sm:gap-x-2 sm:pt-4 sm:text-sm lg:justify-start">
                <span aria-hidden="true" className="text-emerald-700">✓</span>
                <span>{s.trust_line}</span>
                <Link href="/methodology" className="font-bold text-slate-900 underline decoration-amber-400 underline-offset-4 hover:text-amber-800">How we choose</Link>
              </div>
            )}
          </div>

          <aside aria-label={`${SCORE_NAME} scoring method`} className="rounded-2xl border border-white/80 bg-white/90 p-3.5 shadow-sm ring-1 ring-slate-200/70 backdrop-blur sm:p-6 sm:shadow-lg sm:shadow-slate-900/5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="hidden text-xs font-extrabold uppercase tracking-[0.16em] text-amber-700 sm:block">Our review method</p>
                <h2 className="text-base font-extrabold tracking-tight text-slate-950 sm:mt-1 sm:text-xl">{SCORE_NAME}</h2>
                <p className="mt-0.5 text-[11px] text-slate-500 sm:hidden">Five weighted factors · scored out of 100</p>
              </div>
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-xs font-black text-amber-900 ring-1 ring-amber-200 sm:h-12 sm:w-12 sm:rounded-2xl sm:text-sm">100</span>
            </div>
            <p className="mt-2 hidden text-sm leading-relaxed text-slate-600 sm:block">Every model is assessed across five factors, weighted for practical buying decisions.</p>
            <div className="mt-5 hidden space-y-3.5 sm:block">
              {SCORE_FACTORS.map((factor) => (
                <div key={factor.key}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-slate-700">{factor.label}</span>
                    <span className="font-bold tabular-nums text-slate-500">{factor.weight}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500" style={{ width: `${factor.weight}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:mt-5 sm:gap-3 sm:pt-4">
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 sm:rounded-xl sm:px-3 sm:py-2.5">
                <p className="text-base font-extrabold tabular-nums text-slate-950 sm:text-lg">{cats.length}</p>
                <p className="text-[10px] font-semibold text-slate-500 sm:text-[11px]">Categories</p>
              </div>
              <div className="rounded-lg bg-slate-50 px-2.5 py-1.5 sm:rounded-xl sm:px-3 sm:py-2.5">
                <p className="text-base font-extrabold tabular-nums text-slate-950 sm:text-lg">{listedProducts}</p>
                <p className="text-[10px] font-semibold text-slate-500 sm:text-[11px]">Models compared</p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section id="categories" className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">What are you buying?</h2>
          <p className="text-sm text-slate-600">Pick a category to compare every model we list, or buy our pick for most homes.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 md:gap-x-5 md:gap-y-4 lg:grid-cols-5">
          {cats.map((c) => {
            const img = c.image || c.pick?.images[0];
            return (
              <div key={c.slug} className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300">
                <Link href={`/${c.slug}`} className="block">
                  <div className="relative flex aspect-[4/3] items-center justify-center bg-slate-50">
                    {img ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt={c.name} loading="lazy" className="h-full w-full object-contain p-2" />
                    ) : (
                      <CategoryIcon emoji={categoryIcon(c)} svg={c.iconSvg} size={56} className="text-slate-400" />
                    )}
                    {c.pick && (
                      <span className="absolute left-2 top-2 rounded-md bg-emerald-600 px-1.5 py-0.5 text-[11px] font-extrabold leading-none text-white">
                        {c.pick.score.totalScore}
                      </span>
                    )}
                  </div>
                </Link>
                <div className="flex flex-1 flex-col px-3.5 py-3">
                  <Link href={`/${c.slug}`} className="text-sm font-bold leading-snug text-slate-900 hover:text-amber-700 md:text-base">{c.name}</Link>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {c.count} items{c.count > 0 ? ` · from ${inr(c.startingPrice)}` : ''}
                  </p>
                  {c.pick && (
                    <div className="mt-3 flex flex-1 flex-col justify-end">
                      <div className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                        <div className="flex items-center justify-between gap-1.5 whitespace-nowrap">
                          <span className="min-w-0 truncate text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">Our pick</span>
                          <span className="shrink-0 text-xs font-extrabold text-slate-900 md:text-sm">{inr(c.pick.currentPrice)}</span>
                        </div>
                        <Link href={`/${c.pick.categorySlug}/${c.pick.slug}`} title={c.pick.title} className="mt-1 block truncate text-xs font-semibold text-slate-900 hover:underline">
                          {c.pick.title}
                        </Link>
                      </div>
                      <a
                        href={c.pick.affiliateUrl}
                        target="_blank"
                        rel="nofollow sponsored noopener"
                        className="mt-2 block w-full rounded-lg bg-amber-400 py-2.5 text-center text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"
                      >
                        Buy on Amazon
                      </a>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section id="price-drops" className="space-y-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Price drops this week</h2>
          <p className="text-sm text-slate-600">Amazon prices at least 3% lower than about a week ago, from our own price checks. The product page shows today’s price.</p>
        </div>
        {drops.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">No big price drops this week. Check back soon.</p>
        ) : (
          <div className="kf-noscroll -mx-3 flex snap-x snap-mandatory gap-3 overflow-x-auto px-3 pb-1 sm:-mx-4 sm:px-4 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-3">
            {drops.slice(0, 6).map((item) => {
              const ch = priceChange(item);
              if (!ch) return null;
              const down = ch.dir === 'down';
              return (
                <article key={item.slug} className="flex w-[84%] shrink-0 snap-start flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-sm sm:w-[60%] md:w-auto md:shrink">
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-2">
                    <span className="truncate text-xs font-bold uppercase tracking-wide text-slate-500">{item.categoryName}</span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold leading-none text-white ${down ? 'bg-emerald-600' : 'bg-rose-600'}`}>
                      {down ? '▼' : '▲'} {ch.pct}%
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col gap-3 p-4">
                    <div className="flex gap-3">
                      <Link href={`/${item.categorySlug}/${item.slug}`} className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-white">
                        {item.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.images[0]} alt={item.title} loading="lazy" className="h-full w-full object-contain p-1" />
                        ) : (
                          <span className="text-[10px] text-slate-400">No image</span>
                        )}
                      </Link>
                      <Link href={`/${item.categorySlug}/${item.slug}`} className="line-clamp-3 text-base font-bold leading-snug text-slate-900 hover:text-amber-700">
                        {item.title}
                      </Link>
                    </div>

                    <div>
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className={`text-2xl font-black leading-none ${down ? 'text-emerald-700' : 'text-rose-600'}`}>{inr(item.currentPrice)}</span>
                        <span className="text-sm text-slate-400 line-through">{inr(ch.ref)}</span>
                      </div>
                      <p className={`mt-1 text-sm font-bold ${down ? 'text-emerald-700' : 'text-rose-600'}`}>
                        {down ? `You save ${inr(ch.amount)}` : `${inr(ch.amount)} more than last week`}
                      </p>
                      {item.lowestInDays > 0 && down && (
                        <p className="mt-1 text-xs font-semibold text-slate-500">📉 Lowest we’ve recorded in {item.lowestInDays} days</p>
                      )}
                    </div>

                    <div className="mt-auto grid grid-cols-2 gap-2 pt-1">
                      <a href={item.affiliateUrl} target="_blank" rel="nofollow sponsored noopener" className="rounded-lg bg-amber-400 px-3 py-2.5 text-center text-sm font-extrabold text-slate-950 transition hover:bg-amber-300">
                        Buy on Amazon
                      </a>
                      <Link href={`/${item.categorySlug}/${item.slug}`} className="rounded-lg border-2 border-slate-800 bg-transparent px-3 py-2.5 text-center text-sm font-bold text-slate-800 transition hover:bg-slate-100">
                        View details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {guides.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Before you buy</h2>
            <Link href="/blog" className="text-sm font-semibold text-amber-700 hover:underline">All guides →</Link>
          </div>
          <div className="space-y-3">
            {guides.map((p) => {
              const categoryName = cats.find((category) => category.slug === p.categorySlug)?.name;
              return (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-amber-300 hover:shadow-sm sm:gap-4 sm:p-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-amber-100 via-amber-50 to-white sm:h-24 sm:w-32">
                    {p.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.coverImage} alt="" loading="lazy" className="h-full w-full object-cover" />
                    ) : (
                      <div className="grid h-full place-items-center text-2xl" aria-hidden="true">📘</div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-bold uppercase tracking-wide text-amber-700 sm:text-xs">
                      {categoryName && <span>{categoryName}</span>}
                      {categoryName && <span aria-hidden="true" className="text-slate-300">·</span>}
                      <span className="text-slate-500">{fmtDate(p.publishedAt)}</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-slate-500">{readMinutes(p.content)} min read</span>
                    </div>
                    <h3 className="mt-1 line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 group-hover:text-amber-700 sm:text-base">{p.title}</h3>
                    {p.excerpt && <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm">{p.excerpt}</p>}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8">
        <h2 className="text-xl font-bold text-slate-900">How the {SCORE_NAME} works</h2>
        <p className="mt-1 text-sm text-slate-600">Out of 100, on five factors, from maker specs, Amazon buyer ratings and warranty terms. A research-based judgment, not a lab test.</p>
        <ul className="mt-4 grid gap-3 md:grid-cols-5">
          {FACTORS.map(([t, d]) => (
            <li key={t} className="rounded-lg bg-slate-50 p-3">
              <p className="text-sm font-bold text-slate-900">{t}</p>
              <p className="mt-1 text-xs text-slate-600">{d}</p>
            </li>
          ))}
        </ul>
        <Link href="/methodology" className="mt-4 inline-block text-sm font-semibold text-amber-700 hover:underline">Read the full method →</Link>
      </section>

      {brands.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900">Popular brands</h2>
          <div className="flex flex-wrap gap-2">
            {brands.slice(0, 16).map((b) => (
              <Link key={b.slug} href={`/brands/${b.slug}`} className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:border-slate-400">
                {b.name} <span className="text-xs text-slate-400">({b.count})</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <WhatsAppBox url={s.whatsapp_url} title={s.whatsapp_title} text={s.whatsapp_text} />
    </div>
  );
}
