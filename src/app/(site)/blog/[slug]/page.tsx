import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllCategories, getPostBySlug, getPosts } from '@/lib/data';
import { getSettings } from '@/lib/settings';
import { fmtDate, readMinutes } from '@/lib/format';
import { Content } from '@/components/Content';
import { Breadcrumb, type Crumb } from '@/components/Breadcrumb';
import { AuthorAvatar } from '@/components/AuthorAvatar';
import { WhatsAppIcon } from '@/components/WhatsAppIcon';
import { socialMetadata } from '@/lib/seo-metadata';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  const settings = await getSettings();
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt || settings.site_description;
  return {
    title,
    description,
    alternates: { canonical: `/blog/${post.slug}` },
    ...await socialMetadata({
      title,
      description,
      path: `/blog/${post.slug}`,
      image: post.coverImage,
      type: 'article',
      publishedTime: post.publishedAt,
      modifiedTime: post.updatedAt || post.publishedAt,
    }),
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, cats, recent, s] = await Promise.all([getPostBySlug(slug), getAllCategories(), getPosts({ limit: 6 }), getSettings()]);
  if (!post) notFound();

  const cat = cats.find((c) => c.slug === post.categorySlug);
  const more = recent.filter((p) => p.slug !== post.slug).slice(0, 3);
  const minutes = readMinutes(post.content);

  const published = fmtDate(post.publishedAt);
  const updated = fmtDate(post.updatedAt);
  const showUpdated = Boolean(post.updatedAt) && updated !== published && new Date(post.updatedAt) > new Date(post.publishedAt);

  // same year as the publish date → "10 Dec" is enough, keeps the second line short on phones
  const sameYear = new Date(post.updatedAt).getFullYear() === new Date(post.publishedAt).getFullYear();
  const updatedShort = sameYear
    ? new Date(post.updatedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : updated;

  const crumbs: Crumb[] = [{ label: 'Guides', href: '/blog' }, ...(cat ? [{ label: cat.name, href: `/blog?cat=${cat.slug}` }] : []), { label: post.title }];

  const url = `${s.site_url.replace(/\/$/, '')}/blog/${post.slug}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.seoDescription || post.excerpt || undefined,
    datePublished: post.publishedAt,
    dateModified: showUpdated ? post.updatedAt : post.publishedAt,
    image: post.coverImage || undefined,
    mainEntityOfPage: url,
    author: { '@type': 'Person', name: s.author_name },
    publisher: { '@type': 'Organization', name: s.site_name },
  };

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Breadcrumb items={crumbs} />

      <header className="space-y-4">
        {cat && (
          <Link href={`/${cat.slug}`} className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-amber-800 hover:bg-amber-200">
            {cat.name}
          </Link>
        )}
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-5xl">{post.title}</h1>
        {post.excerpt && (
          <aside aria-label="Article summary" className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 sm:px-5 sm:py-4">
            <p className="mb-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-amber-800">Quick summary</p>
            <p className="text-[15px] leading-relaxed text-slate-700 sm:text-base">{post.excerpt}</p>
          </aside>
        )}

        <div className="flex items-center justify-between gap-3 border-y border-slate-200 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <AuthorAvatar name={s.author_name} photo={s.author_photo} size={40} />
            <div className="min-w-0 leading-snug">
              <p className="truncate text-sm">
                <b className="font-extrabold text-slate-900">{s.author_name}</b>
                <span className="text-slate-300"> · </span>
                <span className="text-xs text-slate-500">{minutes} min read</span>
              </p>
              <p className="truncate text-xs text-slate-500">
                Published {published}
                {showUpdated && (
                  <>
                    <span className="text-slate-300"> · </span>
                    <span className="font-semibold text-emerald-700">Updated {updatedShort}</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <a
            href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`${post.title}\n${url}`)}`}
            target="_blank"
            rel="noopener"
            aria-label="Share on WhatsApp"
            className="flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#25D366] text-sm font-bold text-white hover:bg-[#1ebe5b] sm:w-auto sm:rounded-lg sm:px-3.5"
          >
            <WhatsAppIcon size={18} />
            <span className="hidden sm:inline">Share</span>
          </a>
        </div>
      </header>

      <div className="text-[17px]">
        <Content markdown={post.content} />
      </div>

      {cat && (
        <Link href={`/${cat.slug}`} className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-900 hover:border-amber-400">
          <span>Compare all {cat.name} we list</span>
          <span aria-hidden="true">→</span>
        </Link>
      )}

      <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <AuthorAvatar name={s.author_name} photo={s.author_photo} size={44} />
        <div className="text-sm">
          <p className="font-extrabold text-slate-900">{s.author_name}{s.author_role ? <span className="font-medium text-slate-500"> · {s.author_role}</span> : null}</p>
          <p className="mt-0.5 text-slate-600">{s.author_bio}</p>
          <p className="mt-2 text-xs text-slate-400">{s.affiliate_footer}</p>
        </div>
      </div>

      {more.length > 0 && (
        <section className="space-y-3 border-t border-slate-200 pt-6">
          <h2 className="text-xl font-extrabold text-slate-900">More guides</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {more.map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-sm">
                {p.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.coverImage} alt="" loading="lazy" className="aspect-[16/9] w-full object-cover" />
                ) : (
                  <div className="grid aspect-[16/9] place-items-center bg-gradient-to-br from-amber-100 to-white text-3xl">📘</div>
                )}
                <div className="p-3">
                  <p className="text-sm font-bold leading-snug text-slate-900 group-hover:text-amber-700">{p.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{fmtDate(p.publishedAt)}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
