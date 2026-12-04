import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllCategories, getPosts } from '@/lib/data';
import { getSettings } from '@/lib/settings';
import { fmtDate, readMinutes } from '@/lib/format';
import type { PostRecord } from '@/lib/types';
import { Breadcrumb } from '@/components/Breadcrumb';
import { AuthorAvatar } from '@/components/AuthorAvatar';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Buying guides & comparisons',
  description: 'Buying guides and comparisons for home and kitchen appliances in India.',
  alternates: { canonical: '/blog' },
};

function Cover({ post, className }: { post: PostRecord; className: string }) {
  return post.coverImage ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={post.coverImage} alt={post.title} loading="lazy" className={`object-cover ${className}`} />
  ) : (
    <div className={`grid place-items-center bg-gradient-to-br from-amber-100 via-amber-50 to-white text-4xl ${className}`}>📘</div>
  );
}

export default async function BlogIndex({ searchParams }: { searchParams: Promise<{ cat?: string }> }) {
  const sp = await searchParams;
  const [cats, all, s] = await Promise.all([getAllCategories(), getPosts(), getSettings()]);
  const list = sp.cat ? all.filter((p) => p.categorySlug === sp.cat) : all;
  const usedCats = cats.filter((c) => all.some((p) => p.categorySlug === c.slug));
  const catName = (slug: string) => cats.find((c) => c.slug === slug)?.name;
  const [featured, ...rest] = list;

  const meta = (p: PostRecord) => (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
      <AuthorAvatar name={s.author_name} photo={s.author_photo} size={22} />
      <b className="text-slate-800">{s.author_name}</b>
      <span aria-hidden="true">·</span>
      <span>{fmtDate(p.publishedAt)}</span>
      <span aria-hidden="true">·</span>
      <span>{readMinutes(p.content)} min read</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <Breadcrumb items={[{ label: 'Guides' }]} />

      <header className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-amber-50 p-5 md:p-7">
        <h1 className="text-2xl font-extrabold text-slate-900 md:text-4xl">Buying guides &amp; comparisons</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 md:text-base">
          Honest, India-first advice before you buy: what matters, what does not, and which models are worth your money.
        </p>
        <p className="mt-3 text-xs font-bold text-slate-500">{all.length} articles</p>
      </header>

      {usedCats.length > 0 && (
        <div className="kf-noscroll -mx-3 flex gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
          <Link href="/blog" className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold ${!sp.cat ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}`}>All</Link>
          {usedCats.map((c) => (
            <Link key={c.slug} href={`/blog?cat=${c.slug}`} className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-semibold ${sp.cat === c.slug ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'}`}>{c.name}</Link>
          ))}
        </div>
      )}

      {list.length === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">No articles yet.</p>
      ) : (
        <>
          {featured && (
            <Link href={`/blog/${featured.slug}`} className="group grid overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md md:grid-cols-2">
              <Cover post={featured} className="aspect-[16/9] w-full md:aspect-auto md:h-full md:min-h-[260px]" />
              <div className="flex flex-col justify-center gap-3 p-5 md:p-8">
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-500 px-3 py-0.5 text-xs font-extrabold text-slate-950">Latest</span>
                  {catName(featured.categorySlug) && <span className="text-xs font-bold uppercase tracking-wide text-amber-700">{catName(featured.categorySlug)}</span>}
                </div>
                <h2 className="text-xl font-extrabold leading-snug text-slate-900 group-hover:text-amber-700 md:text-3xl">{featured.title}</h2>
                {featured.excerpt && <p className="line-clamp-3 text-sm text-slate-600 md:text-base">{featured.excerpt}</p>}
                {meta(featured)}
              </div>
            </Link>
          )}

          {rest.length > 0 && (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((p) => (
                <Link key={p.slug} href={`/blog/${p.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md">
                  <Cover post={p} className="aspect-[16/9] w-full" />
                  <div className="flex flex-1 flex-col gap-2 p-4">
                    {catName(p.categorySlug) && <span className="text-xs font-bold uppercase tracking-wide text-amber-700">{catName(p.categorySlug)}</span>}
                    <h2 className="text-lg font-extrabold leading-snug text-slate-900 group-hover:text-amber-700">{p.title}</h2>
                    {p.excerpt && <p className="line-clamp-2 text-sm text-slate-600">{p.excerpt}</p>}
                    <div className="mt-auto pt-2">{meta(p)}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
