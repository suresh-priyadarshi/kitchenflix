import { notFound, redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// /compare/product-a-vs-product-b  →  /compare?models=product-a,product-b
export default async function ComparePair({ params }: { params: Promise<{ pair: string }> }) {
  const { pair } = await params;
  const parts = pair.split('-vs-').filter(Boolean);
  if (parts.length < 2) notFound();
  redirect(`/compare?models=${parts.slice(0, 4).join(',')}`);
}
