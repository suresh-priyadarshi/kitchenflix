import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllCategories, getPageBySlug } from '@/lib/data';
import { Content } from '@/components/Content';
import { CategoryView, categoryMetadata } from '@/components/views/CategoryView';
import { getSettings } from '@/lib/settings';
import { socialMetadata } from '@/lib/seo-metadata';

export const dynamic = 'force-dynamic';

// /mixer-grinders  → category page.   /methodology → static page.
async function isCategory(slug: string) {
  return (await getAllCategories()).some((c) => c.slug === slug);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (await isCategory(slug)) return categoryMetadata(slug);
  const page = await getPageBySlug(slug);
  if (!page) return {};
  const settings = await getSettings();
  const description = page.seoDescription || settings.site_description;
  return {
    title: page.title,
    description,
    alternates: { canonical: `/${page.slug}` },
    ...await socialMetadata({ title: page.title, description, path: `/${page.slug}` }),
  };
}

export default async function SlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (await isCategory(slug)) return <CategoryView slug={slug} />;

  const page = await getPageBySlug(slug);
  if (!page) notFound();
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-extrabold text-slate-900 md:text-4xl">{page.title}</h1>
      <Content markdown={page.content} />
    </article>
  );
}
