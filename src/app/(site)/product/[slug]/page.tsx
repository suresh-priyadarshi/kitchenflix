import { notFound, permanentRedirect } from 'next/navigation';
import { getProductBySlug } from '@/lib/data';

export const dynamic = 'force-dynamic';

// Old address /product/some-product → /category-name/some-product
export default async function OldProductUrl({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();
  permanentRedirect(`/${product.categorySlug}/${product.slug}`);
}
