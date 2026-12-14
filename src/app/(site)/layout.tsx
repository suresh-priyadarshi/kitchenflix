import type { Metadata } from 'next';
import Link from 'next/link';
import Script from 'next/script';
import { Source_Serif_4 } from 'next/font/google';
import { getAllProducts, getCategoriesWithStats, getPages, groupCategories } from '@/lib/data';
import { getSettings, parseLinkLines, parseSocialProfileUrls } from '@/lib/settings';
import { socialMetadata } from '@/lib/seo-metadata';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { categoryIcon } from '@/lib/category-icon';
import '../globals.css';

// Georgia-style serif for the whole site. Source Serif 4 is used because it looks the same on every phone
// and has normal (lining) numbers, which keeps prices like ₹7,090 easy to read. Georgia is the fallback.
const serif = Source_Serif_4({ subsets: ['latin'], display: 'swap', variable: '--font-source-serif' });

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const title = s.site_meta_title.trim() || `${s.site_name} — Home & Kitchen Appliances Scored for Indian Homes`;
  let base: URL | undefined;
  try {
    base = new URL(s.site_url);
  } catch {
    base = undefined;
  }
  return {
    metadataBase: base,
    title: {
      default: title,
      template: `%s | ${s.site_name}`,
    },
    description: s.site_description,
    robots: { index: true, follow: true },
    ...await socialMetadata({ title, description: s.site_description, path: '/', image: s.og_image, titleIncludesSiteName: true }),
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

        <SiteFooter
          siteName={s.site_name}
          about={s.footer_about}
          email={s.contact_email}
          whatsappUrl={s.whatsapp_url}
          affiliate={s.affiliate_footer}
          pages={footerPages.map((p) => ({ slug: p.slug, title: p.title }))}
          budgetLinks={budgetLinks}
        />
      </body>
    </html>
  );
}
