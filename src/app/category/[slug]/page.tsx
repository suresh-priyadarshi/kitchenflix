import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllCategories, getProductsByCategory } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = await getAllCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const products = await getProductsByCategory(slug);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">
          ← All Categories
        </Link>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">
          Best {category.name} in India ({new Date().getFullYear()})
        </h1>
      </div>

      {products.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No products added to this category yet. Add one from <Link href="/admin" className="text-amber-700 underline">/admin</Link>.
        </div>
      ) : (
        <div className="space-y-4">
          {products.map((p) => (
            <div
              key={p.slug}
              className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="flex items-center gap-2">
                  {p.isEditorPick && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">
                      Our Top Pick
                    </span>
                  )}
                  <span className="rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                    Indian Kitchen Score: {p.score.totalScore}/100
                  </span>
                  <span className="text-xs text-slate-500">
                    ★ {p.amazonRating} ({p.amazonReviewCount.toLocaleString('en-IN')})
                  </span>
                </div>
                <Link
                  href={`/product/${p.slug}`}
                  className="block text-xl font-bold text-slate-900 hover:text-amber-700"
                >
                  {p.title}
                </Link>
                <p className="text-sm text-slate-600">{p.verdict}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {Object.entries(p.specs).map(([k, v]) => (
                    <span
                      key={k}
                      className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                    >
                      <strong>{k}:</strong> {v}
                    </span>
                  ))}
                </div>
              </div>

              <div className="shrink-0 text-left md:text-right space-y-2">
                <p className="text-2xl font-extrabold text-slate-900">
                  ₹{p.currentPrice.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-slate-400 line-through">
                  MRP ₹{p.mrp.toLocaleString('en-IN')}
                </p>
                <a
                  href={p.affiliateUrl}
                  target="_blank"
                  rel="nofollow sponsored noopener"
                  className="inline-block rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300 transition"
                >
                  Buy on Amazon
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
