import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllCategories, getPosts } from '@/lib/data';
import { getSettings } from '@/lib/settings';
import { fmtDate, readMinutes } from '@/lib/format';
import type { PostRecord } from '@/lib/types';
import { Breadcrumb } from '@/components/Breadcrumb';
import { AuthorAvatar } from '@/components/AuthorAvatar';
import { socialMetadata } from '@/lib/seo-metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const title = 'Buying guides & comparisons';
  const description = 'Buying guides and comparisons for home and kitchen appliances in India.';
  return {
    title,
    description,
    alternates: { canonical: '/blog' },
    ...await socialMetadata({ title, description, path: '/blog' }),
  };
}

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
          <div className="space-y-3">
            {list.map((p, i) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 transition hover:border-amber-300 hover:shadow-sm sm:gap-4 sm:p-4">
                <Cover post={p} className="h-20 w-24 shrink-0 rounded-xl sm:h-24 sm:w-32" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {i === 0 && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-900">Latest</span>}
                    {catName(p.categorySlug) && <span className="text-[10px] font-bold uppercase tracking-wide text-amber-700 sm:text-xs">{catName(p.categorySlug)}</span>}
                  </div>
                  <h2 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 group-hover:text-amber-700 sm:text-lg">{p.title}</h2>
                  {p.excerpt && <p className="line-clamp-2 text-xs leading-relaxed text-slate-600 sm:text-sm">{p.excerpt}</p>}
                  <div className="pt-1">{meta(p)}</div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
