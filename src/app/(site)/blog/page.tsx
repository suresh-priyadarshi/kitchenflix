import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllCategories, getPosts } from '@/lib/data';
import { fmtDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Buying guides & comparisons',
  description: 'Buying guides and comparisons for home and kitchen appliances in India.',
  alternates: { canonical: '/blog' },
};

export default async function BlogIndex({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const sp = await searchParams;
  const [cats, all] = await Promise.all([getAllCategories(), getPosts()]);
  const list = sp.cat ? all.filter((p) => p.categorySlug === sp.cat) : all;
  const usedCats = cats.filter((c) => all.some((p) => p.categorySlug === c.slug));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Buying guides &amp; comparisons</h1>
        <p className="mt-1 text-sm text-slate-600">{all.length} articles, newest first.</p>
      </div>
      {usedCats.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <Link href="/blog" className={`rounded-full border px-3 py-1 text-xs font-medium ${!sp.cat ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>All</Link>
          {usedCats.map((c) => (
            <Link key={c.slug} href={`/blog?cat=${c.slug}`} className={`rounded-full border px-3 py-1 text-xs font-medium ${sp.cat === c.slug ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700'}`}>{c.name}</Link>
          ))}
        </div>
      )}
      {list.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">No articles yet.</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {list.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300">
              {p.coverImage && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.coverImage} alt="" loading="lazy" className="h-40 w-full object-cover" />
              )}
              <div className="p-4">
                <p className="text-[11px] text-slate-500">{fmtDate(p.publishedAt)}</p>
                <p className="mt-1 text-base font-bold text-slate-900">{p.title}</p>
                {p.excerpt && <p className="mt-1 line-clamp-3 text-xs text-slate-600">{p.excerpt}</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
