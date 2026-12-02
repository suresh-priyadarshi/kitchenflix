import { permanentRedirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// Old address /category/mixer-grinders → /mixer-grinders
export default async function OldCategoryUrl({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  permanentRedirect(`/${slug}`);
}
