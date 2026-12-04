import type { MetadataRoute } from 'next';
import { getAllCategories, getAllProducts, getBrands, getPages, getPosts } from '@/lib/data';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [s, cats, prods, posts, pages, brands] = await Promise.all([
    getSettings(),
    getAllCategories(),
    getAllProducts(),
    getPosts(),
    getPages(),
    getBrands(),
  ]);
  const base = s.site_url.replace(/\/$/, '');
  const now = new Date();
  return [
    { url: base, lastModified: now, priority: 1 },
    { url: `${base}/compare`, lastModified: now, priority: 0.5 },
    { url: `${base}/blog`, lastModified: now, priority: 0.7 },
    ...cats.map((c) => ({ url: `${base}/${c.slug}`, lastModified: now, priority: 0.9 })),
    ...prods.map((p) => ({ url: `${base}/${p.categorySlug}/${p.slug}`, lastModified: p.updatedAt ? new Date(p.updatedAt) : now, priority: 0.8 })),
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: new Date(p.updatedAt || p.publishedAt), priority: 0.7 })),
    ...pages.map((p) => ({ url: `${base}/${p.slug}`, lastModified: now, priority: 0.4 })),
    ...brands.map((b) => ({ url: `${base}/brands/${b.slug}`, lastModified: now, priority: 0.5 })),
  ];
}
