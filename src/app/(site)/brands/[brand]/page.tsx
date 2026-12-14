import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllProducts } from '@/lib/data';
import { slugify } from '@/lib/format';
import { CategoryListing } from '@/components/CategoryListing';
import { socialMetadata } from '@/lib/seo-metadata';

export const dynamic = 'force-dynamic';

async function load(brand: string) {
  const list = (await getAllProducts()).filter((p) => slugify(p.brand) === brand);
  return { list, name: list[0]?.brand };
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const { name } = await load(brand);
  if (!name) return {};
  const title = `${name} appliances in India: reviews & prices`;
  const description = `All ${name} appliances we review, scored for Indian homes with live Amazon prices.`;
  return {
    title,
    description,
    alternates: { canonical: `/brands/${brand}` },
    ...await socialMetadata({ title, description, path: `/brands/${brand}` }),
  };
}

export default async function BrandPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  const { list, name } = await load(brand);
  if (!name) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/" className="text-xs font-medium text-slate-500 hover:text-slate-900">← Home</Link>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900">{name} appliances in India</h1>
        <p className="mt-1 text-sm text-slate-600">{list.length} {name} models we list, scored for Indian homes.</p>
      </div>
      <CategoryListing products={list} />
    </div>
  );
}
