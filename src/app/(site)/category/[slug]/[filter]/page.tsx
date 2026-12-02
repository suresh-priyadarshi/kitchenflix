import { permanentRedirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// Old address /category/mixer-grinders/under-3000 → /mixer-grinders/under-3000
export default async function OldBudgetUrl({ params }: { params: Promise<{ slug: string; filter: string }> }) {
  const { slug, filter } = await params;
  permanentRedirect(`/${slug}/${filter}`);
}
