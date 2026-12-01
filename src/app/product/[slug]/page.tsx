import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getProductBySlug } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    brand: { '@type': 'Brand', name: product.brand },
    review: {
      '@type': 'Review',
      reviewRating: {
        '@type': 'Rating',
        ratingValue: product.score.totalScore,
        bestRating: 100,
      },
      author: { '@type': 'Organization', name: 'KitchenFlix.in' },
    },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: product.currentPrice,
      availability: 'https://schema.org/InStock',
      url: product.affiliateUrl,
    },
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Link
        href={`/category/${product.categorySlug}`}
        className="text-xs font-medium text-slate-500 hover:text-slate-900"
      >
        ← Back to {product.categoryName}
      </Link>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
          <div className="space-y-2">
            <span className="rounded-md bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              Indian Kitchen Score: {product.score.totalScore} / 100
            </span>
            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
              {product.title}
            </h1>
            <p className="text-sm text-slate-600">{product.verdict}</p>
          </div>

          <div className="shrink-0 rounded-xl bg-slate-50 p-4 border border-slate-200 min-w-[220px]">
            <p className="text-xs text-slate-500">Live Amazon Price</p>
            <p className="text-3xl font-extrabold text-slate-900">
              ₹{product.currentPrice.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-emerald-700 font-medium mt-1">
              Lowest recorded in {product.lowestInDays} days
            </p>
            <a
              href={product.affiliateUrl}
              target="_blank"
              rel="nofollow sponsored noopener"
              className="mt-3 block w-full rounded-lg bg-amber-400 py-2.5 text-center text-sm font-bold text-slate-950 hover:bg-amber-300"
            >
              Buy on Amazon →
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100">
          <div>
            <h2 className="text-sm font-bold text-emerald-800 mb-2">Why it suits Indian homes</h2>
            <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
              {product.pros.map((pro) => (
                <li key={pro}>{pro}</li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-bold text-rose-800 mb-2">Trade-offs to know</h2>
            <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
              {product.cons.map((con) => (
                <li key={con}>{con}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
