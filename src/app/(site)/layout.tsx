import type { Metadata } from 'next';
import Link from 'next/link';
import Script from 'next/script';
import { Source_Serif_4 } from 'next/font/google';
import { getAllProducts, getCategoriesWithStats, getPages, groupCategories } from '@/lib/data';
import { getSettings, parseLinkLines, parseSocialProfileUrls } from '@/lib/settings';
import { SiteHeader } from '@/components/SiteHeader';
import { categoryIcon } from '@/lib/category-icon';
import '../globals.css';

// Georgia-style serif for the whole site. Source Serif 4 is used because it looks the same on every phone
// and has normal (lining) numbers, which keeps prices like ₹7,090 easy to read. Georgia is the fallback.
const serif = Source_Serif_4({ subsets: ['latin'], display: 'swap', variable: '--font-source-serif' });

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
      default: s.site_meta_title.trim() || `${s.site_name} — Home & Kitchen Appliances Scored for Indian Homes`,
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
  const gaOk = /^G-[A-Z0-9]+$/i.test(s.ga_id);
  let siteUrl: string | undefined;
  try {
    const parsed = new URL(s.site_url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      parsed.hash = '';
      parsed.search = '';
      siteUrl = parsed.toString().replace(/\/+$/, '');
    }
  } catch {
    // Invalid site URL: omit URL-based Organization properties until it is corrected.
  }
  let organizationLogo: string | undefined;
  if (s.organization_logo) {
    try {
      const logo = new URL(s.organization_logo, siteUrl);
      if (logo.protocol === 'https:' || logo.protocol === 'http:') organizationLogo = logo.toString();
    } catch {
      // Ignore an invalid logo URL rather than emitting invalid structured data.
    }
  }
  const socialProfiles = parseSocialProfileUrls(s.organization_same_as);
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': siteUrl ? `${siteUrl}/#organization` : undefined,
    name: s.organization_name.trim() || s.site_name,
    url: siteUrl,
    logo: organizationLogo ? { '@type': 'ImageObject', url: organizationLogo } : undefined,
    sameAs: socialProfiles.length ? socialProfiles : undefined,
    email: s.contact_email.trim() || undefined,
    telephone: s.contact_phone.trim() || undefined,
  };
  const organizationJson = JSON.stringify(organizationJsonLd).replace(/</g, '\\u003c');

  return (
    <html lang="en" className={serif.variable}>
      <body className="bg-slate-50 font-sans text-slate-900 antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: organizationJson }} />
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

        <SiteHeader
          siteName={s.site_name}
          products={products}
          whatsappUrl={s.whatsapp_url}
          groups={grouped.map(([name, list]) => ({
            name,
            items: list.map((c) => ({ slug: c.slug, name: c.name, count: c.count, icon: categoryIcon(c), iconSvg: c.iconSvg })),
          }))}
        />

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
