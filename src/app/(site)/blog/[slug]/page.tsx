import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllCategories, getAllProducts, getPostBySlug, getPosts } from '@/lib/data';
import { getSettings } from '@/lib/settings';
import { fmtDate } from '@/lib/format';
import { splitProductEmbeds } from '@/lib/markdown';
import { Prose } from '@/components/Prose';
import { ProductMiniCard } from '@/components/ProductMiniCard';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.excerpt || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: { type: 'article', images: post.coverImage ? [post.coverImage] : undefined },
  };
}

export default async function BlogPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [post, products, cats, recent, s] = await Promise.all([
    getPostBySlug(slug),
    getAllProducts(),
    getAllCategories(),
    getPosts({ limit: 5 }),
    getSettings(),
  ]);
  if (!post) notFound();

  const parts = splitProductEmbeds(post.content);
  const cat = cats.find((c) => c.slug === post.categorySlug);
  const more = recent.filter((p) => p.slug !== post.slug).slice(0, 4);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    datePublished: post.publishedAt,
    image: post.coverImage || undefined,
    author: { '@type': 'Organization', name: s.site_name },
    publisher: { '@type': 'Organization', name: s.site_name },
  };

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav className="text-xs text-slate-500">
        <Link href="/" className="hover:text-slate-900">Home</Link> / <Link href="/blog" className="hover:text-slate-900">Guides</Link>
      </nav>
      <header className="space-y-2">
        <h1 className="text-3xl font-extrabold leading-tight text-slate-900 md:text-4xl">{post.title}</h1>
        <p className="text-xs text-slate-500">
          {fmtDate(post.publishedAt)} · by {s.author_name}
        </p>
      </header>
      {post.coverImage && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.coverImage} alt={post.title} className="w-full rounded-xl border border-slate-200 object-cover" />
      )}
      {post.excerpt && <p className="text-lg text-slate-600">{post.excerpt}</p>}

      <div>
        {parts.map((part, i) => {
          if (part.type === 'md') return <Prose key={i} markdown={part.text} />;
          const p = products.find((x) => x.slug === part.slug);
          return p ? <ProductMiniCard key={i} p={p} /> : null;
        })}
      </div>

      {cat && (
        <Link href={`/category/${cat.slug}`} className="block rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-semibold text-amber-900 hover:border-amber-400">
          Compare all {cat.name} →
        </Link>
      )}
      <p className="text-[11px] text-slate-500">{s.affiliate_footer}</p>

      {more.length > 0 && (
        <section className="space-y-2 border-t border-slate-200 pt-6">
          <h2 className="text-lg font-bold text-slate-900">More guides</h2>
          <ul className="space-y-1.5 text-sm">
            {more.map((p) => (
              <li key={p.slug}><Link href={`/blog/${p.slug}`} className="font-medium text-amber-700 hover:underline">{p.title}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
