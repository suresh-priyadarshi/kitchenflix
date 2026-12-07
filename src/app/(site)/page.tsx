import Link from 'next/link';
import { getBrands, getCategoriesWithStats, getPosts, getWeeklyPriceDrops } from '@/lib/data';
import { getSettings } from '@/lib/settings';
import { fmtDate, inr } from '@/lib/format';
import { WhatsAppBox } from '@/components/WhatsAppBox';
import { categoryIcon } from '@/lib/category-icon';
import { priceChange } from '@/lib/price-change';
import { SCORE_FACTORS, SCORE_NAME } from '@/lib/scoring';
import { CategoryIcon } from '@/components/CategoryIcon';

export const dynamic = 'force-dynamic';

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

  return (
    <div className="space-y-10 md:space-y-14">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8 md:p-12">
        {s.hero_badge && (
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">{s.hero_badge}</span>
        )}
        <h1 className="mt-4 max-w-3xl text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl md:text-5xl">{s.hero_title}</h1>
        <p className="mt-3 max-w-2xl text-sm text-slate-600 sm:text-base md:text-lg">{s.hero_subtitle}</p>
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
          {s.hero_primary_label && (
            <Link href={s.hero_primary_url || '/compare'} className="rounded-xl bg-slate-900 px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-slate-800">
              {s.hero_primary_label}
            </Link>
          )}
          {s.hero_secondary_label && (
            <Link href={s.hero_secondary_url || '/#price-drops'} className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-50">
              {s.hero_secondary_label}
              {s.hero_secondary_url.includes('price-drops') ? ` (${drops.length})` : ''}
            </Link>
          )}
        </div>
        {s.trust_line && <p className="mt-4 text-xs font-medium text-slate-500">{s.trust_line} <Link href="/methodology" className="underline">How we choose</Link></p>}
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
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {guides.map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300">
                {p.coverImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt="" loading="lazy" className="h-36 w-full object-cover" />
                )}
                <div className="p-4">
                  <p className="text-[11px] text-slate-500">{fmtDate(p.publishedAt)}</p>
                  <p className="mt-1 text-base font-bold text-slate-900">{p.title}</p>
                  {p.excerpt && <p className="mt-1 line-clamp-2 text-xs text-slate-600">{p.excerpt}</p>}
                </div>
              </Link>
            ))}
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
