import Link from 'next/link';
import { getAllCategories, getAllProducts, getWeeklyPriceDrops } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [categories, products, priceDrops] = await Promise.all([
    getAllCategories(),
    getAllProducts(),
    getWeeklyPriceDrops(),
  ]);

  const editorPicks = products.filter((p) => p.isEditorPick);

  return (
    <div className="space-y-14">
      <section className="rounded-2xl border border-slate-200 bg-white p-8 md:p-12 shadow-xs">
        <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          KitchenFlix · Scored for Indian kitchens, not Western ones
        </span>
        <h1 className="mt-4 text-3xl md:text-5xl font-extrabold tracking-tight text-slate-900 max-w-3xl">
          Find the right appliance for your Indian home
        </h1>
        <p className="mt-4 text-base md:text-lg text-slate-600 max-w-2xl">
          Only models rated 4★ or higher by 100+ Amazon buyers, scored for kadhais, wet grinding,
          tadka smoke, and hard borewell water.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/compare"
            className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition"
          >
            Compare Models Side-by-Side
          </Link>
          <a
            href="#price-drops"
            className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
          >
            View Price Drops ({priceDrops.length})
          </a>
        </div>
      </section>

      <section id="categories" className="space-y-4">
        <h2 className="text-2xl font-bold text-slate-900">What are you buying?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat) => {
            const catProducts = products.filter((p) => p.categorySlug === cat.slug);
            const pick = editorPicks.find((p) => p.categorySlug === cat.slug) || catProducts[0];
            return (
              <div
                key={cat.slug}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 hover:border-slate-300 transition"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/category/${cat.slug}`}
                      className="text-lg font-bold text-slate-900 hover:text-amber-700"
                    >
                      {cat.name}
                    </Link>
                    <span className="text-xs text-slate-500">
                      {catProducts.length} listed · from ₹{cat.startingPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                  {pick && (
                    <div className="mt-4 rounded-lg bg-slate-50 p-3 border border-slate-100">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                        Our Pick · Score {pick.score.totalScore}/100
                      </span>
                      <Link
                        href={`/product/${pick.slug}`}
                        className="mt-1 block text-sm font-semibold text-slate-900 hover:underline"
                      >
                        {pick.title}
                      </Link>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">
                          ₹{pick.currentPrice.toLocaleString('en-IN')}
                        </span>
                        <a
                          href={pick.affiliateUrl}
                          target="_blank"
                          rel="nofollow sponsored noopener"
                          className="rounded-md bg-amber-400 px-2.5 py-1 text-xs font-bold text-slate-950 hover:bg-amber-300"
                        >
                          Buy on Amazon
                        </a>
                      </div>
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
          <p className="text-sm text-slate-600">
            Verified price drops of 3% or more tracked by KitchenFlix.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {priceDrops.map((item) => {
            const dropPct = Math.round(
              ((item.previousPrice - item.currentPrice) / item.previousPrice) * 100
            );
            return (
              <div
                key={item.slug}
                className="rounded-xl border border-slate-200 bg-white p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">{item.categoryName}</span>
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                      −{dropPct}%
                    </span>
                  </div>
                  <Link
                    href={`/product/${item.slug}`}
                    className="mt-2 block text-base font-bold text-slate-900 hover:text-amber-700"
                  >
                    {item.title}
                  </Link>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-baseline justify-between">
                  <div>
                    <span className="text-lg font-extrabold text-slate-900">
                      ₹{item.currentPrice.toLocaleString('en-IN')}
                    </span>
                    <span className="ml-2 text-xs line-through text-slate-400">
                      ₹{item.previousPrice.toLocaleString('en-IN')}
                    </span>
                    <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                      Lowest recorded in {item.lowestInDays} days
                    </p>
                  </div>
                  <a
                    href={item.affiliateUrl}
                    target="_blank"
                    rel="nofollow sponsored noopener"
                    className="text-xs font-bold text-amber-700 hover:underline"
                  >
                    Amazon →
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
