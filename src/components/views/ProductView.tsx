import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllProducts, getProductBySlug } from '@/lib/data';
import { getSettings } from '@/lib/settings';
import { fmtDate, inr, ordinal, pctOff } from '@/lib/format';
import type { Faq, ProductRecord } from '@/lib/types';
import { Faqs, faqJsonLd } from '@/components/Faqs';
import { Prose } from '@/components/Prose';
import { ProductGallery } from '@/components/ProductGallery';
import { WhatsAppBox } from '@/components/WhatsAppBox';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { ScoreRing } from '@/components/ScoreRing';
import { scoreStyle } from '@/lib/score-style';

export async function productMetadata(slug: string): Promise<Metadata> {
  const p = await getProductBySlug(slug);
  if (!p) return {};
  return {
    title: `${p.title} Review — ${p.score.totalScore}/100`,
    description: `${p.title}: Indian Kitchen Score ${p.score.totalScore}/100. Price ${inr(p.currentPrice)}. ${p.verdict}`.slice(0, 300),
    alternates: { canonical: `/${p.categorySlug}/${p.slug}` },
    openGraph: p.images[0] ? { images: [p.images[0]] } : undefined,
  };
}

const FACTORS: { label: string; key: keyof ProductRecord['score']; weight: number; desc: string }[] = [
  { label: 'Indian cooking / home fit', key: 'indianCookingFit', weight: 35, desc: 'How well it suits Indian food and home conditions.' },
  { label: 'Space efficiency', key: 'spaceFit', weight: 20, desc: 'Size and footprint for an Indian kitchen or home.' },
  { label: 'Power performance', key: 'powerVoltage', weight: 20, desc: 'Power and capacity for the job, and Indian voltage.' },
  { label: 'After-sales service', key: 'serviceWarranty', weight: 15, desc: 'Service network and warranty in India.' },
  { label: 'Value for money', key: 'valueForMoney', weight: 10, desc: 'What you get for the price against rivals.' },
];

const Stars = ({ rating }: { rating: number }) => {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  return (
    <span
      aria-hidden="true"
      className="text-base tracking-tight"
      style={{ background: `linear-gradient(90deg,#f59e0b ${pct}%,#e2e8f0 ${pct}%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}
    >
      ★★★★★
    </span>
  );
};

export async function ProductView({ slug }: { slug: string }) {
  const [product, all, s] = await Promise.all([getProductBySlug(slug), getAllProducts(), getSettings()]);
  if (!product) notFound();

  const siblings = all.filter((p) => p.categorySlug === product.categorySlug && p.slug !== product.slug);
  const ranked = [product, ...siblings].sort((a, b) => b.score.totalScore - a.score.totalScore);
  const rank = ranked.findIndex((p) => p.slug === product.slug) + 1;
  const cheaper = siblings.filter((p) => p.currentPrice < product.currentPrice).length;

  const alts = [...siblings]
    .sort((a, b) => {
      const d = (x: ProductRecord) =>
        Math.abs(x.score.totalScore - product.score.totalScore) / 5 +
        (Math.abs(x.currentPrice - product.currentPrice) / product.currentPrice) * 3;
      return d(a) - d(b);
    })
    .slice(0, 3);

  // ---- auto-generated key facts
  const catLower = product.categoryName.toLowerCase();
  const facts: string[] = [`Scores ${product.score.totalScore}/100: ${ordinal(rank)} of the ${ranked.length} ${catLower} we list.`];
  if (siblings.length) facts.push(`At ${inr(product.currentPrice)}, ${cheaper} of the ${ranked.length} cost less.`);
  const wattMatch = Object.values(product.specs).join(' ').match(/(\d{2,4})\s*W\b/i);
  const rate = Number(s.electricity_rate) || 7;
  if (wattMatch) {
    const w = Number(wattMatch[1]);
    facts.push(`Draws ${w} W at full power: about ${inr((w / 1000) * rate)} for each hour at full power (₹${rate} a unit).`);
  }
  for (const a of alts) {
    const diff = a.currentPrice - product.currentPrice;
    const sd = product.score.totalScore - a.score.totalScore;
    facts.push(
      `The ${a.title} costs ${diff === 0 ? 'the same' : `${inr(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'}`} and scores ${sd === 0 ? 'the same' : `${Math.abs(sd)} point${Math.abs(sd) === 1 ? '' : 's'} ${sd > 0 ? 'lower' : 'higher'}`}.`
    );
  }

  // ---- FAQs (yours first, then automatic ones)
  const off = pctOff(product.mrp, product.currentPrice);
  const autoFaqs: Faq[] = [
    {
      q: `What is the lowest price for ${product.title}?`,
      a:
        `It's ${inr(product.currentPrice)} on Amazon.` +
        (off > 0 ? ` The MRP is ${inr(product.mrp)}, so that's ${off}% off.` : '') +
        (product.flipkartPrice ? ` On Flipkart it was ${inr(product.flipkartPrice)} when we last checked; prices change often, so compare both before buying.` : ''),
    },
    {
      q: `How good is ${product.brand} after-sales service in India?`,
      a: `${product.brand} scores ${product.score.serviceWarranty}/100 for After-Sales Service in our Indian Kitchen Score™: our judgment of how established its service network and warranty are in India.${product.warranty ? ` Warranty on this model: ${product.warranty}.` : ''}`,
    },
    {
      q: `How well does the ${product.title} suit Indian homes?`,
      a: `It scores ${product.score.indianCookingFit}/100 on the Indian cooking / home fit factor of our Indian Kitchen Score™. This is our research-based judgment, not a lab test.`,
    },
  ];
  const faqs = [...product.faqs, ...autoFaqs];

  // ---- table of alternatives
  const specKeys = Object.keys(product.specs).slice(0, 8);
  const compareCols = [product, ...alts];

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      brand: { '@type': 'Brand', name: product.brand },
      image: product.images.length ? product.images : undefined,
      description: product.verdict,
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.amazonRating,
        reviewCount: product.amazonReviewCount,
      },
      review: {
        '@type': 'Review',
        reviewRating: { '@type': 'Rating', ratingValue: product.score.totalScore, bestRating: 100 },
        author: { '@type': 'Organization', name: s.site_name },
      },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: product.currentPrice,
        availability: 'https://schema.org/InStock',
        url: product.affiliateUrl,
      },
    },
    faqJsonLd(faqs),
  ];

  const shareText = encodeURIComponent(`${product.title} — ${inr(product.currentPrice)} on ${s.site_name}\n${s.site_url}/${product.categorySlug}/${product.slug}`);

  // ---- score extras
  const total = product.score.totalScore;
  const st = scoreStyle(total);
  const avgOf = (pick: (p: ProductRecord) => number) => Math.round(ranked.reduce((a, p) => a + pick(p), 0) / ranked.length);
  const avgTotal = avgOf((p) => p.score.totalScore);
  const beats = siblings.length >= 2 ? Math.round((siblings.filter((p) => p.score.totalScore < total).length / siblings.length) * 100) : null;
  const ratingNum = parseFloat(product.amazonRating) || 0;
  const best = {
    price: Math.min(...compareCols.map((p) => p.currentPrice)),
    score: Math.max(...compareCols.map((p) => p.score.totalScore)),
    rating: Math.max(...compareCols.map((p) => parseFloat(p.amazonRating) || 0)),
  };
  const bestCell = 'bg-emerald-50 font-bold text-emerald-800';

  return (
    <div className="space-y-8 pb-24 md:space-y-10 md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900">Home</Link> <span>/</span>
        <Link href={`/${product.categorySlug}`} className="hover:text-slate-900">{product.categoryName}</Link> <span>/</span>
        <span className="max-w-[60vw] truncate text-slate-700">{product.title}</span>
      </nav>

      {/* ================= HERO ================= */}
      <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs">
        <div className="grid md:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <div className="bg-gradient-to-br from-slate-50 to-amber-50/60 p-4 sm:p-6 md:p-8">
            <ProductGallery images={product.images} alt={product.title} />
          </div>

          <div className="space-y-4 p-4 sm:p-6 md:p-8">
            <div className="flex flex-wrap items-center gap-2">
              {product.badge && <span className="rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold text-slate-950">★ {product.badge}</span>}
              {product.isEditorPick && <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white">Our pick</span>}
              <Link href={`/brands/${product.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="rounded-full border border-slate-200 px-3 py-1 text-xs font-bold text-slate-600 hover:border-slate-400">
                {product.brand}
              </Link>
            </div>

            <h1 className="break-words text-xl font-extrabold leading-tight text-slate-900 sm:text-2xl md:text-3xl">{product.title}</h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="flex items-center gap-2">
                <Stars rating={ratingNum} />
                <span className="text-sm font-bold text-slate-900">{product.amazonRating}</span>
                <span className="text-xs text-slate-500">({product.amazonReviewCount.toLocaleString('en-IN')} Amazon ratings)</span>
              </span>
              <a href="#verdict" className={`flex items-center gap-2 rounded-full ${st.soft} px-3 py-1 text-xs font-extrabold ${st.text}`}>
                Kitchen Score {total}/100 · {st.label}
              </a>
            </div>

            {product.bestFor && (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                <span className="font-extrabold text-slate-900">Best for:</span> {product.bestFor}
              </p>
            )}

            {Object.keys(product.specs).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(product.specs).slice(0, 4).map(([k, v]) => (
                  <span key={k} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700">
                    <b className="text-slate-900">{k}:</b> {v}
                  </span>
                ))}
              </div>
            )}

            {/* price + buttons */}
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4 md:p-5">
              <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                <p className="text-3xl font-black text-slate-900 md:text-4xl">{inr(product.currentPrice)}</p>
                {off > 0 && (
                  <>
                    <p className="pb-1 text-sm text-slate-400 line-through">{inr(product.mrp)}</p>
                    <span className="mb-1 rounded-md bg-emerald-600 px-2 py-0.5 text-xs font-extrabold text-white">{off}% OFF</span>
                  </>
                )}
              </div>
              {product.lowestInDays > 0 && (
                <p className="mt-1 text-xs font-bold text-emerald-700">📉 Lowest we’ve recorded in {product.lowestInDays} days</p>
              )}
              <p className="mt-1 text-[11px] text-slate-500">
                Price from our last check{product.updatedAt ? ` (${fmtDate(product.updatedAt)})` : ''}. Amazon shows today’s price.
              </p>

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                <a
                  href={product.affiliateUrl}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-3.5 text-base font-extrabold text-slate-950 shadow-sm transition hover:bg-amber-300 sm:col-span-2"
                >
                  Buy on Amazon <span aria-hidden="true">→</span>
                </a>
                {product.flipkartUrl && (
                  <a
                    href={product.flipkartUrl}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                    className="flex items-center justify-center rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-500 sm:col-span-2"
                  >
                    Flipkart{product.flipkartPrice ? ` · ${inr(product.flipkartPrice)}` : ''} →
                  </a>
                )}
                <Link
                  href={`/compare?models=${[product.slug, ...alts.slice(0, 2).map((a) => a.slug)].join(',')}`}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-800 transition hover:bg-slate-50"
                >
                  ⚖️ Compare
                </Link>
                <a
                  href={`https://api.whatsapp.com/send?text=${shareText}`}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#1ebe5b]"
                >
                  <WhatsAppIcon size={18} /> Share
                </a>
              </div>

              <p className="mt-3 text-[11px] text-slate-500">
                We earn a small commission at no extra cost to you. <Link href="/affiliate-disclosure" className="underline">Learn more</Link>
                {product.warranty ? ` · Warranty: ${product.warranty}` : ''}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ================= TABS ================= */}
      <nav className="sticky top-[57px] z-30 -mx-1 flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 text-sm font-bold text-slate-600 shadow-xs">
        {[['verdict', 'Verdict & score'], ['compare', 'Compare'], ['specs', 'Specs'], ['faq', 'FAQ']].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="whitespace-nowrap rounded-xl px-4 py-2 transition hover:bg-amber-50 hover:text-amber-800">{label}</a>
        ))}
      </nav>

      {/* ================= SCORE + VERDICT ================= */}
      <section id="verdict" className="scroll-mt-28 space-y-5">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-slate-900 to-slate-700 px-5 py-4 text-white md:px-6">
            <div>
              <h2 className="text-lg font-extrabold">Indian Kitchen Score™</h2>
              <p className="text-xs text-slate-300">Scored for Indian homes on five factors</p>
            </div>
            <Link href="/methodology" className="shrink-0 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold hover:bg-white/20">How we score</Link>
          </div>

          <div className="grid gap-6 p-5 md:grid-cols-[250px_minmax(0,1fr)] md:gap-8 md:p-6">
            <div className="flex flex-col items-center rounded-2xl bg-slate-50 p-5 text-center">
              <ScoreRing score={total} size={150} />
              <span className={`mt-3 rounded-full px-4 py-1 text-xs font-extrabold ${st.soft} ${st.text}`}>{st.label}</span>
              <dl className="mt-4 w-full space-y-2 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                  <dt className="text-slate-500">Rank in {product.categoryName}</dt>
                  <dd className="font-extrabold text-slate-900">{ordinal(rank)} of {ranked.length}</dd>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                  <dt className="text-slate-500">Category average</dt>
                  <dd className="font-extrabold text-slate-900">
                    {avgTotal} <span className={total >= avgTotal ? 'text-emerald-600' : 'text-rose-600'}>({total >= avgTotal ? '+' : ''}{total - avgTotal})</span>
                  </dd>
                </div>
                {beats !== null && (
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <dt className="text-slate-500">Scores higher than</dt>
                    <dd className="font-extrabold text-slate-900">{beats}% of rivals</dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="space-y-5">
              {FACTORS.map((f) => {
                const v = product.score[f.key];
                const fs = scoreStyle(v);
                const avg = avgOf((p) => p.score[f.key]);
                return (
                  <div key={f.key}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-extrabold text-slate-900">
                        {f.label} <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">{f.weight}% weight</span>
                      </p>
                      <p className={`text-sm font-black ${fs.text}`}>{v}<span className="text-xs font-bold text-slate-400">/100</span></p>
                    </div>
                    <div className="relative mt-2 h-3 rounded-full bg-slate-100">
                      <div className={`h-3 rounded-full ${fs.bar}`} style={{ width: `${Math.min(100, v)}%` }} />
                      {ranked.length > 1 && (
                        <span title={`Category average ${avg}`} className="absolute top-1/2 h-5 w-0.5 -translate-y-1/2 rounded bg-slate-700/70" style={{ left: `${Math.min(99, avg)}%` }} />
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{f.desc} Adds {Math.round((v * f.weight) / 100)} of {f.weight} points.</p>
                  </div>
                );
              })}
              {ranked.length > 1 && <p className="text-[11px] text-slate-400">▎ The dark tick on each bar marks the average of all {product.categoryName.toLowerCase()} we list.</p>}
              <p className="text-[11px] text-slate-400">A research-based judgment from specs, Amazon ratings and warranty terms. It is not a lab test.</p>
            </div>
          </div>
        </div>

        <div className="relative rounded-2xl border border-emerald-200 bg-emerald-50 p-5 pl-6 text-sm leading-relaxed text-slate-800 md:p-6 md:pl-8 md:text-base">
          <span className="absolute left-0 top-0 h-full w-1.5 rounded-l-2xl bg-emerald-500" />
          <p className="mb-1 text-xs font-extrabold uppercase tracking-wider text-emerald-700">Bottom line</p>
          {product.verdict}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-emerald-800">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-100">👍</span> What we like
            </h2>
            <ul className="space-y-2 text-sm text-slate-700">
              {product.pros.map((x) => (
                <li key={x} className="flex gap-2"><span className="mt-0.5 text-emerald-600">✓</span><span>{x}</span></li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-rose-200 bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-rose-800">
              <span className="grid h-6 w-6 place-items-center rounded-full bg-rose-100">👎</span> What could be better
            </h2>
            <ul className="space-y-2 text-sm text-slate-700">
              {product.cons.map((x) => (
                <li key={x} className="flex gap-2"><span className="mt-0.5 text-rose-600">✕</span><span>{x}</span></li>
              ))}
            </ul>
          </div>
          {product.goodFit.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">🎯 A good fit for</h2>
              <ul className="space-y-1.5 text-sm text-slate-700">{product.goodFit.map((x) => <li key={x} className="flex gap-2"><span className="text-amber-600">•</span>{x}</li>)}</ul>
            </div>
          )}
          {product.skipIf.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="mb-3 text-sm font-extrabold text-slate-900">🚫 Skip it if you want</h2>
              <ul className="space-y-1.5 text-sm text-slate-700">{product.skipIf.map((x) => <li key={x} className="flex gap-2"><span className="text-slate-400">•</span>{x}</li>)}</ul>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-extrabold text-slate-900">💡 Key facts</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {facts.map((f) => (
              <li key={f} className="flex gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
                <span className="mt-0.5 text-amber-500">◆</span>
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>

        {product.details && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <h2 className="mb-3 text-lg font-extrabold text-slate-900">In detail</h2>
            <Prose markdown={product.details} />
          </div>
        )}

        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          {s.author_photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.author_photo} alt={s.author_name} className="h-12 w-12 rounded-full object-cover" />
          ) : (
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-amber-100 text-lg font-black text-amber-800">{s.author_name.charAt(0)}</span>
          )}
          <p className="text-xs text-slate-600">
            Researched by <b className="text-slate-900">{s.author_name}</b>{s.author_role ? ` · ${s.author_role}` : ''}. {s.author_bio}
            {product.updatedAt ? ` Last updated ${fmtDate(product.updatedAt)}.` : ''}
          </p>
        </div>
      </section>

      {/* ================= COMPARE ================= */}
      {alts.length > 0 && (
        <section id="compare" className="scroll-mt-28 space-y-3">
          <h2 className="text-xl font-extrabold text-slate-900">How it compares</h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="p-3 text-xs font-semibold text-slate-500">Product</th>
                  {compareCols.map((p, i) => (
                    <th key={p.slug} className={`min-w-[190px] p-3 align-top ${i === 0 ? 'bg-amber-50' : ''}`}>
                      {i === 0 ? (
                        <span className="text-slate-900">{p.title} <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">THIS</span></span>
                      ) : (
                        <Link href={`/${p.categorySlug}/${p.slug}`} className="text-slate-900 hover:text-amber-700">{p.title}</Link>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-3 font-medium text-slate-600">Price</td>
                  {compareCols.map((p) => <td key={p.slug} className={`p-3 font-bold ${p.currentPrice === best.price ? bestCell : ''}`}>{inr(p.currentPrice)}</td>)}
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-600">Kitchen Score</td>
                  {compareCols.map((p) => <td key={p.slug} className={`p-3 ${p.score.totalScore === best.score ? bestCell : ''}`}>{p.score.totalScore}/100</td>)}
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-600">Amazon rating</td>
                  {compareCols.map((p) => <td key={p.slug} className={`p-3 ${(parseFloat(p.amazonRating) || 0) === best.rating ? bestCell : ''}`}>★ {p.amazonRating} ({p.amazonReviewCount.toLocaleString('en-IN')})</td>)}
                </tr>
                {specKeys.map((k) => (
                  <tr key={k}>
                    <td className="p-3 font-medium text-slate-600">{k}</td>
                    {compareCols.map((p) => <td key={p.slug} className="p-3 text-slate-700">{p.specs[k] || '—'}</td>)}
                  </tr>
                ))}
                <tr>
                  <td className="p-3 font-medium text-slate-600">Side by side</td>
                  {compareCols.map((p, i) => (
                    <td key={p.slug} className="p-3 text-xs font-bold">
                      {i === 0 ? '—' : <Link href={`/compare/${product.slug}-vs-${p.slug}`} className="text-amber-700 hover:underline">Compare →</Link>}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-400">Green marks the best value in each row.</p>
          <Link href={`/${product.categorySlug}`} className="inline-block text-sm font-bold text-amber-700 hover:underline">See all {product.categoryName} →</Link>
        </section>
      )}

      {/* ================= SPECS ================= */}
      <section id="specs" className="scroll-mt-28 space-y-3">
        <h2 className="text-xl font-extrabold text-slate-900">Full specifications</h2>
        <dl className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white sm:grid-cols-2">
          {Object.entries(product.specs).map(([k, v], i) => (
            <div key={k} className={`flex justify-between gap-4 border-slate-100 p-3.5 text-sm sm:border-b ${i % 2 === 0 ? 'sm:border-r' : ''}`}>
              <dt className="font-medium text-slate-500">{k}</dt>
              <dd className="text-right font-semibold text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {product.careTips.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold text-slate-900">Care &amp; maintenance</h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {product.careTips.map((t) => (
              <li key={t} className="flex gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700"><span>🧽</span>{t}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-white p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-amber-700">Ready to buy?</p>
          <p className="text-2xl font-black text-slate-900">{inr(product.currentPrice)}</p>
        </div>
        <a href={product.affiliateUrl} target="_blank" rel="nofollow sponsored noopener" className="rounded-xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-sm hover:bg-amber-300">
          Buy on Amazon →
        </a>
      </div>

      <Faqs faqs={faqs} />
      <WhatsAppBox url={s.whatsapp_url} title={s.whatsapp_title} text={s.whatsapp_text} />

      {/* ================= MOBILE STICKY BUY BAR ================= */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white p-3 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] md:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-3">
          <div className="min-w-0">
            <p className="text-lg font-black leading-none text-slate-900">{inr(product.currentPrice)}</p>
            {off > 0 && <p className="text-[11px] font-bold text-emerald-700">{off}% off</p>}
          </div>
          <a
            href={product.affiliateUrl}
            target="_blank"
            rel="nofollow sponsored noopener"
            className="flex-1 rounded-xl bg-amber-400 py-3 text-center text-sm font-extrabold text-slate-950"
          >
            Buy on Amazon →
          </a>
        </div>
      </div>
    </div>
  );
}
