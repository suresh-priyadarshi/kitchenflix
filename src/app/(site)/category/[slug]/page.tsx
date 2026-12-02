import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllCategories, getPosts, getProductsByCategory } from '@/lib/data';
import { fmtDate, inr } from '@/lib/format';
import { CategoryListing } from '@/components/CategoryListing';
import { Faqs, faqJsonLd } from '@/components/Faqs';
import { Prose } from '@/components/Prose';

export const dynamic = 'force-dynamic';

const BUDGET_STEPS = [1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 30000, 50000, 75000, 100000];

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const cat = (await getAllCategories()).find((c) => c.slug === slug);
  if (!cat) return {};
  const year = new Date().getFullYear();
  return {
    title: cat.seoTitle || `Best ${cat.name} in India (${year})`,
    description:
      cat.seoDescription ||
      `Compare the best ${cat.name.toLowerCase()} in India, scored for Indian homes with live Amazon prices.`,
    alternates: { canonical: `/category/${slug}` },
  };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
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

  return (
    <div className="space-y-8">
      {category.faqs.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(category.faqs)) }} />
      )}
      <div>
        <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">← All categories</Link>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Best {category.name} in India ({new Date().getFullYear()})
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {products.length} products compared · each rated 4★ or higher on Amazon · scored for Indian homes
        </p>
      </div>

      {category.intro && <Prose markdown={category.intro} className="max-w-3xl" />}

      {picks.length > 0 && (
        <div className="grid gap-3 md:grid-cols-3">
          {picks.slice(0, 3).map((p) => (
            <Link key={p.slug} href={`/product/${p.slug}`} className="rounded-xl border border-amber-200 bg-amber-50 p-4 hover:border-amber-400">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">{p.badge}</p>
              <p className="mt-1 text-sm font-bold text-slate-900">{p.title}</p>
              {p.bestFor && <p className="mt-1 text-xs text-slate-600">{p.bestFor}</p>}
              <p className="mt-2 text-sm font-extrabold text-slate-900">{inr(p.currentPrice)} · Score {p.score.totalScore}</p>
            </Link>
          ))}
        </div>
      )}

      {budgets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="text-xs font-bold uppercase text-slate-500">By budget</span>
          {budgets.map((b) => (
            <Link key={b} href={`/category/${slug}/under-${b}`} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 hover:border-slate-400">
              Under {inr(b)}
            </Link>
          ))}
        </div>
      )}

      {products.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No products added to this category yet.
        </div>
      ) : (
        <CategoryListing products={products} />
      )}

      <Faqs faqs={category.faqs} />

      {guides.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-bold text-slate-900">{category.name} guides &amp; comparisons</h2>
          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {guides.map((g) => (
              <li key={g.slug}>
                <Link href={`/blog/${g.slug}`} className="flex items-center justify-between gap-4 p-4 text-sm hover:bg-slate-50">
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
