import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllCategories, getPosts, getProductsByCategory } from '@/lib/data';
import { fmtDate, inr } from '@/lib/format';
import { CategoryListing } from '@/components/CategoryListing';
import { Faqs, faqJsonLd } from '@/components/Faqs';
import { Prose } from '@/components/Prose';
import { CategoryIcon } from '@/components/CategoryIcon';
import { categoryIcon } from '@/lib/category-icon';

const BUDGET_STEPS = [1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 50000, 75000, 100000];

export async function categoryMetadata(slug: string): Promise<Metadata> {
  const cat = (await getAllCategories()).find((c) => c.slug === slug);
  if (!cat) return {};
  const year = new Date().getFullYear();
  return {
    title: cat.seoTitle || `Best ${cat.name} in India (${year})`,
    description:
      cat.seoDescription ||
      `Compare the best ${cat.name.toLowerCase()} in India, scored for Indian homes with live Amazon prices.`,
    alternates: { canonical: `/${slug}` },
  };
}

export async function CategoryView({ slug }: { slug: string }) {
  const category = (await getAllCategories()).find((c) => c.slug === slug);
  if (!category) notFound();

  const [products, guides] = await Promise.all([
    getProductsByCategory(slug),
    getPosts({ categorySlug: slug, limit: 9 }),
  ]);

  const budgets = BUDGET_STEPS.filter((b) => {
    const n = products.filter((p) => p.currentPrice <= b).length;
    return n >= 2 && n < products.length;
  }).slice(0, 5);

  const picks = (['Best Overall', 'Best Value', 'Budget Pick', 'Premium Pick'] as const)
    .map((b) => products.find((p) => p.badge === b))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const year = new Date().getFullYear();
  const cheapest = products.length ? Math.min(...products.map((p) => p.currentPrice)) : 0;
  const topScore = products.length ? Math.max(...products.map((p) => p.score.totalScore)) : 0;

  return (
    <div className="space-y-5">
      {category.faqs.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(category.faqs)) }} />
      )}

      <nav className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900">Home</Link> <span>/</span>
        <span className="text-slate-700">{category.name}</span>
      </nav>

      {/* header */}
      <header className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-amber-50 p-4 md:p-6">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-amber-100 text-slate-800 md:h-16 md:w-16">
          <CategoryIcon emoji={categoryIcon(category)} svg={category.iconSvg} size={34} />
        </span>
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold leading-tight text-slate-900 md:text-3xl">
            Best {category.name} in India ({year})
          </h1>
          <p className="mt-1 text-sm text-slate-600">Every model rated 4★ or higher on Amazon and scored for Indian homes.</p>
          {products.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-bold">
              <span className="rounded-full bg-white px-3 py-1 text-slate-700 ring-1 ring-slate-200">{products.length} items</span>
              <span className="rounded-full bg-white px-3 py-1 text-slate-700 ring-1 ring-slate-200">From {inr(cheapest)}</span>
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700 ring-1 ring-emerald-200">Top score {topScore}/100</span>
            </div>
          )}
        </div>
      </header>

      {/* top picks */}
      {picks.length > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {picks.slice(0, 3).map((p) => (
            <Link key={p.slug} href={`/${p.categorySlug}/${p.slug}`} className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 transition hover:border-amber-400">
              <span className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-amber-100 bg-white">
                {p.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.images[0]} alt="" className="h-full w-full object-contain p-1" />
                ) : (
                  <span className="text-xl">★</span>
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-extrabold uppercase tracking-wide text-amber-800">★ {p.badge}</span>
                <span className="mt-0.5 line-clamp-2 block text-sm font-bold leading-snug text-slate-900">{p.title}</span>
                <span className="mt-1 block text-sm font-extrabold text-slate-900">
                  {inr(p.currentPrice)} <span className="font-semibold text-emerald-700">· Score {p.score.totalScore}</span>
                </span>
              </span>
            </Link>
          ))}
        </div>
      )}

      {category.intro && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5">
          <Prose markdown={category.intro} className="max-w-3xl text-[15px]" />
        </div>
      )}

      {budgets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500">By budget</span>
          {budgets.map((b) => (
            <Link key={b} href={`/${slug}/under-${b}`} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-semibold text-slate-700 hover:border-amber-400 hover:text-amber-800">
              Under {inr(b)}
            </Link>
          ))}
        </div>
      )}

      {products.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No products added to this category yet.
        </div>
      ) : (
        <CategoryListing products={products} />
      )}

      <Faqs faqs={category.faqs} />

      {guides.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-extrabold text-slate-900">{category.name} guides &amp; comparisons</h2>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link href={`/blog/${g.slug}`} className="flex items-center justify-between gap-4 px-4 py-3 text-sm hover:bg-slate-50">
                  <span className="font-semibold text-slate-900">{g.title}</span>
                  <span className="shrink-0 text-xs text-slate-500">{fmtDate(g.publishedAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
