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

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductBySlug(slug);
  if (!p) return {};
  return {
    title: `${p.title} Review — ${p.score.totalScore}/100`,
    description: `${p.title}: Indian Kitchen Score ${p.score.totalScore}/100. Price ${inr(p.currentPrice)}. ${p.verdict}`.slice(0, 300),
    alternates: { canonical: `/product/${p.slug}` },
    openGraph: p.images[0] ? { images: [p.images[0]] } : undefined,
  };
}

const FACTORS: [string, keyof ProductRecord['score']][] = [
  ['Indian cooking / home fit', 'indianCookingFit'],
  ['Space efficiency', 'spaceFit'],
  ['Power performance', 'powerVoltage'],
  ['After-sales service', 'serviceWarranty'],
  ['Value for money', 'valueForMoney'],
];

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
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

  const shareText = encodeURIComponent(`${product.title} — ${inr(product.currentPrice)} on ${s.site_name}\n${s.site_url}/product/${product.slug}`);

  return (
    <div className="space-y-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <nav className="text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900">Home</Link> /{' '}
        <Link href={`/category/${product.categorySlug}`} className="hover:text-slate-900">{product.categoryName}</Link> /{' '}
        <span className="text-slate-700">{product.title}</span>
      </nav>

      <section className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-[360px_1fr] md:p-8">
        <ProductGallery images={product.images} alt={product.title} />
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {product.badge && <span className="rounded bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">{product.badge}</span>}
            <span className="rounded-md bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">Score {product.score.totalScore}/100</span>
            <span className="text-xs text-slate-500">★ {product.amazonRating} ({product.amazonReviewCount.toLocaleString('en-IN')} Amazon ratings)</span>
          </div>
          <Link href={`/brands/${product.brand.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="text-xs font-semibold text-amber-700 hover:underline">{product.brand}</Link>
          <h1 className="text-2xl font-extrabold text-slate-900 md:text-3xl">{product.title}</h1>
          {product.bestFor && <p className="text-sm text-slate-700"><b>Best for:</b> {product.bestFor}</p>}

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <p className="text-3xl font-extrabold text-slate-900">{inr(product.currentPrice)}</p>
              {off > 0 && (
                <p className="pb-1 text-sm text-slate-400">
                  <span className="line-through">{inr(product.mrp)}</span> <span className="font-bold text-emerald-700">{off}% off</span>
                </p>
              )}
            </div>
            {product.lowestInDays > 0 && <p className="mt-1 text-xs font-medium text-emerald-700">Lowest we’ve recorded in {product.lowestInDays} days</p>}
            <p className="mt-1 text-[11px] text-slate-500">Price from our last check{product.updatedAt ? ` (${fmtDate(product.updatedAt)})` : ''}. Amazon shows today’s price.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <a href={product.affiliateUrl} target="_blank" rel="nofollow sponsored noopener" className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300">
                Buy on Amazon →
              </a>
              {product.flipkartUrl && (
                <a href={product.flipkartUrl} target="_blank" rel="nofollow sponsored noopener" className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-500">
                  Flipkart{product.flipkartPrice ? ` ${inr(product.flipkartPrice)}` : ''} →
                </a>
              )}
              <Link href={`/compare?models=${[product.slug, ...alts.slice(0, 2).map((a) => a.slug)].join(',')}`} className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
                Compare
              </Link>
              <a href={`https://api.whatsapp.com/send?text=${shareText}`} target="_blank" rel="noopener" className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50">
                Share
              </a>
            </div>
            <p className="mt-2 text-[11px] text-slate-500">We earn a small commission at no extra cost to you. <Link href="/affiliate-disclosure" className="underline">Learn more</Link></p>
            {product.warranty && <p className="mt-1 text-xs text-slate-600"><b>Warranty:</b> {product.warranty}</p>}
          </div>
        </div>
      </section>

      <nav className="sticky top-[57px] z-30 -mx-1 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white/95 p-1.5 text-sm font-semibold text-slate-600 backdrop-blur-xs">
        {[['verdict', 'Verdict'], ['compare', 'Compare'], ['specs', 'Specs'], ['faq', 'FAQ']].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="rounded-lg px-4 py-1.5 hover:bg-slate-100">{label}</a>
        ))}
      </nav>

      <section id="verdict" className="space-y-6 scroll-mt-28">
        <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 md:grid-cols-[220px_1fr]">
          <div className="text-center">
            <p className="text-5xl font-extrabold text-slate-900">{product.score.totalScore}<span className="text-xl text-slate-400">/100</span></p>
            <p className="mt-1 text-xs font-semibold text-slate-500">Indian Kitchen Score™</p>
          </div>
          <div className="space-y-2.5">
            {FACTORS.map(([label, key]) => (
              <div key={key}>
                <div className="flex justify-between text-xs font-semibold text-slate-700"><span>{label}</span><span>{product.score[key]}/100</span></div>
                <div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${Math.min(100, product.score[key])}%` }} /></div>
              </div>
            ))}
            <p className="pt-1 text-[11px] text-slate-500">A research-based judgment, not a lab test. <Link href="/methodology" className="underline">How we score</Link></p>
          </div>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-slate-800"><b>Bottom line:</b> {product.verdict}</div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-bold text-emerald-800">Pros</h2>
            <ul className="space-y-1 text-sm text-slate-700">{product.pros.map((x) => <li key={x}>✓ {x}</li>)}</ul>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="mb-2 text-sm font-bold text-rose-800">Cons</h2>
            <ul className="space-y-1 text-sm text-slate-700">{product.cons.map((x) => <li key={x}>✗ {x}</li>)}</ul>
          </div>
          {product.goodFit.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-2 text-sm font-bold text-slate-900">A good fit for</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{product.goodFit.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          )}
          {product.skipIf.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="mb-2 text-sm font-bold text-slate-900">Skip it if you want</h2>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{product.skipIf.map((x) => <li key={x}>{x}</li>)}</ul>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-2 text-sm font-bold text-slate-900">Key facts</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
        </div>

        {product.details && (
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="mb-2 text-lg font-bold text-slate-900">In detail</h2>
            <Prose markdown={product.details} />
          </div>
        )}

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
          {s.author_photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={s.author_photo} alt={s.author_name} className="h-12 w-12 rounded-full object-cover" />
          )}
          <p className="text-xs text-slate-600">
            Researched by <b className="text-slate-900">{s.author_name}</b>{s.author_role ? ` · ${s.author_role}` : ''}. {s.author_bio}
            {product.updatedAt ? ` Last updated ${fmtDate(product.updatedAt)}.` : ''}
          </p>
        </div>
      </section>

      {alts.length > 0 && (
        <section id="compare" className="space-y-3 scroll-mt-28">
          <h2 className="text-xl font-bold text-slate-900">How it compares</h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="p-3 text-xs font-semibold text-slate-500">Product</th>
                  {compareCols.map((p, i) => (
                    <th key={p.slug} className="min-w-[190px] p-3 align-top">
                      {i === 0 ? <span className="text-slate-900">{p.title} <span className="text-[10px] text-amber-700">(this)</span></span> : (
                        <Link href={`/product/${p.slug}`} className="text-slate-900 hover:text-amber-700">{p.title}</Link>
                      )}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr><td className="p-3 font-medium text-slate-600">Price</td>{compareCols.map((p) => <td key={p.slug} className="p-3 font-bold">{inr(p.currentPrice)}</td>)}</tr>
                <tr><td className="p-3 font-medium text-slate-600">Kitchen Score</td>{compareCols.map((p) => <td key={p.slug} className="p-3">{p.score.totalScore}/100</td>)}</tr>
                <tr><td className="p-3 font-medium text-slate-600">Amazon rating</td>{compareCols.map((p) => <td key={p.slug} className="p-3">★ {p.amazonRating} ({p.amazonReviewCount.toLocaleString('en-IN')})</td>)}</tr>
                {specKeys.map((k) => (
                  <tr key={k}><td className="p-3 font-medium text-slate-600">{k}</td>{compareCols.map((p) => <td key={p.slug} className="p-3 text-slate-700">{p.specs[k] || '—'}</td>)}</tr>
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
          <Link href={`/category/${product.categorySlug}`} className="text-sm font-semibold text-amber-700 hover:underline">See all {product.categoryName} →</Link>
        </section>
      )}

      <section id="specs" className="space-y-3 scroll-mt-28">
        <h2 className="text-xl font-bold text-slate-900">Full specifications</h2>
        <dl className="grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-2">
          {Object.entries(product.specs).map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 bg-white p-3 text-sm"><dt className="font-medium text-slate-600">{k}</dt><dd className="text-right text-slate-900">{v}</dd></div>
          ))}
        </dl>
      </section>

      {product.careTips.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-xl font-bold text-slate-900">Care &amp; maintenance</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{product.careTips.map((t) => <li key={t}>{t}</li>)}</ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5">
        <p className="text-lg font-extrabold text-slate-900">Ready to buy? {inr(product.currentPrice)}</p>
        <a href={product.affiliateUrl} target="_blank" rel="nofollow sponsored noopener" className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300">Buy on Amazon →</a>
      </div>

      <Faqs faqs={faqs} />
      <WhatsAppBox url={s.whatsapp_url} title={s.whatsapp_title} text={s.whatsapp_text} />
    </div>
  );
}
