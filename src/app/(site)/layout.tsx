import type { Metadata } from 'next';
import Link from 'next/link';
import Script from 'next/script';
import { getAllProducts, getCategoriesWithStats, getPages, groupCategories } from '@/lib/data';
import { getSettings, parseLinkLines } from '@/lib/settings';
import { SearchModal } from '@/components/SearchModal';
import '../globals.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  let base: URL | undefined;
  try {
    base = new URL(s.site_url);
  } catch {
    base = undefined;
  }
  return {
    metadataBase: base,
    title: {
      default: `${s.site_name} — Home & Kitchen Appliances Scored for Indian Homes`,
      template: `%s | ${s.site_name}`,
    },
    description: s.site_description,
    openGraph: {
      siteName: s.site_name,
      locale: 'en_IN',
      type: 'website',
      images: s.og_image ? [s.og_image] : undefined,
    },
    twitter: { card: 'summary_large_image' },
    verification: s.gsc_verification ? { google: s.gsc_verification } : undefined,
  };
}

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, products, cats, pages] = await Promise.all([
    getSettings(),
    getAllProducts(),
    getCategoriesWithStats(),
    getPages(),
  ]);
  const grouped = groupCategories(cats);
  const footerPages = pages.filter((p) => p.inFooter);
  const budgetLinks = parseLinkLines(s.budget_links);
  const [namePre, ...nameRest] = s.site_name.split('.');
  const gaOk = /^G-[A-Z0-9]+$/i.test(s.ga_id);

  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        {gaOk && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${s.ga_id}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${s.ga_id}');`}
            </Script>
          </>
        )}

        {s.banner_text && (
          <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
            {s.banner_text}{' '}
            {s.banner_link1_label && s.banner_link1_url && (
              <Link href={s.banner_link1_url} className="ml-2 font-bold underline">{s.banner_link1_label}</Link>
            )}
            {s.banner_link2_label && s.banner_link2_url && (
              <Link href={s.banner_link2_url} className="ml-3 font-bold underline">{s.banner_link2_label}</Link>
            )}
          </div>
        )}

        <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5">
            <div className="flex items-center gap-6">
              <Link href="/" className="text-lg font-extrabold tracking-tight text-slate-900">
                {nameRest.length ? (
                  <>
                    {namePre}
                    <span className="text-amber-600">.{nameRest.join('.')}</span>
                  </>
                ) : (
                  namePre
                )}
              </Link>
              <nav className="hidden items-center gap-5 text-sm font-medium text-slate-600 md:flex">
                <div className="group relative">
                  <Link href="/#categories" className="hover:text-slate-900">Categories ▾</Link>
                  <div className="invisible absolute left-0 top-full z-50 w-[540px] rounded-xl border border-slate-200 bg-white p-4 opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100">
                    <div className="grid grid-cols-3 gap-4">
                      {grouped.map(([group, list]) => (
                        <div key={group}>
                          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{group}</p>
                          <ul className="space-y-1">
                            {list.map((c) => (
                              <li key={c.slug}>
                                <Link href={`/${c.slug}`} className="text-sm text-slate-700 hover:text-amber-700">
                                  {c.name} <span className="text-xs text-slate-400">{c.count}</span>
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <Link href="/compare" className="hover:text-slate-900">Compare</Link>
                <Link href="/blog" className="hover:text-slate-900">Guides</Link>
                <Link href="/#price-drops" className="hover:text-slate-900">Price Drops</Link>
              </nav>
            </div>
            <div className="flex items-center gap-2">
              <SearchModal products={products} />
              <details className="relative md:hidden">
                <summary aria-label="Menu" className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-lg border border-slate-200 text-slate-700 marker:hidden hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M3 5h14M3 10h14M3 15h14" />
                  </svg>
                </summary>
                <div className="absolute right-0 top-full mt-2 max-h-[70vh] w-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
                  <ul className="space-y-2 text-sm font-medium text-slate-700">
                    <li><Link href="/compare">Compare</Link></li>
                    <li><Link href="/blog">Guides</Link></li>
                    <li><Link href="/#price-drops">Price Drops</Link></li>
                  </ul>
                  {grouped.map(([group, list]) => (
                    <div key={group} className="mt-3 border-t border-slate-100 pt-3">
                      <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{group}</p>
                      <ul className="space-y-1.5 text-sm text-slate-700">
                        {list.map((c) => (
                          <li key={c.slug}><Link href={`/${c.slug}`}>{c.name}</Link></li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </details>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl overflow-x-hidden px-3 py-5 sm:px-4 sm:py-8">{children}</main>

        <footer className="mt-16 border-t border-slate-200 bg-white py-10 text-sm text-slate-600">
          <div className="mx-auto max-w-7xl space-y-8 px-4">
            <div className="grid gap-8 md:grid-cols-5">
              <div className="md:col-span-2">
                <p className="text-lg font-extrabold text-slate-900">{s.site_name}</p>
                <p className="mt-2 text-xs">{s.footer_about}</p>
                {s.contact_email && (
                  <p className="mt-2 text-xs">
                    Email: <a className="font-semibold text-amber-700" href={`mailto:${s.contact_email}`}>{s.contact_email}</a>
                  </p>
                )}
              </div>
              {grouped.slice(0, 3).map(([group, list]) => (
                <div key={group}>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">{group}</p>
                  <ul className="space-y-1 text-xs">
                    {list.map((c) => (
                      <li key={c.slug}><Link href={`/${c.slug}`} className="hover:text-slate-900">{c.name}</Link></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="grid gap-8 border-t border-slate-100 pt-6 md:grid-cols-2">
              {budgetLinks.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">By budget</p>
                  <ul className="space-y-1 text-xs">
                    {budgetLinks.map((l) => (
                      <li key={l.url}><Link href={l.url} className="hover:text-slate-900">{l.label}</Link></li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Resources</p>
                <ul className="space-y-1 text-xs">
                  <li><Link href="/blog" className="hover:text-slate-900">Buying Guides</Link></li>
                  <li><Link href="/compare" className="hover:text-slate-900">Compare Products</Link></li>
                  {footerPages.map((p) => (
                    <li key={p.slug}><Link href={`/${p.slug}`} className="hover:text-slate-900">{p.title}</Link></li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="space-y-1 border-t border-slate-100 pt-6 text-xs text-slate-500">
              <p className="font-semibold text-slate-700">{s.affiliate_footer}</p>
              <p>© {new Date().getFullYear()} {s.site_name}</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
