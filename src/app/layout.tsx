import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllProducts } from '@/lib/data';
import { SearchModal } from '@/components/SearchModal';
import './globals.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'KitchenFlix.in — Home & Kitchen Appliances Scored for Indian Homes',
  description:
    'Independent, India-first appliance research. Only models rated 4★ or higher by 100+ Amazon buyers, scored for Indian kitchens.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const products = await getAllProducts();

  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
            <div className="flex items-center gap-6">
              <Link href="/" className="text-lg font-extrabold tracking-tight text-slate-900">
                Kitchen<span className="text-amber-600">Flix</span>.in
              </Link>
              <nav className="hidden md:flex items-center gap-5 text-sm font-medium text-slate-600">
                <Link href="/#categories" className="hover:text-slate-900">Categories</Link>
                <Link href="/compare" className="hover:text-slate-900">Compare</Link>
                <Link href="/#price-drops" className="hover:text-slate-900">Price Drops</Link>
                <Link href="/admin" className="text-amber-700 hover:underline">Admin</Link>
              </nav>
            </div>
            <SearchModal products={products} />
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>

        <footer className="mt-16 border-t border-slate-200 bg-white py-10 text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-4 space-y-2">
            <p className="font-semibold text-slate-700">
              As an Amazon Associate we earn from qualifying purchases. No paid placements.
            </p>
            <p>© {new Date().getFullYear()} KitchenFlix.in</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
