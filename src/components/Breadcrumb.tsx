import Link from 'next/link';
import { getSettings } from '@/lib/settings';

export interface Crumb {
  label: string;
  href?: string;
}

// One-line breadcrumb with a home icon and matching BreadcrumbList JSON-LD.
export async function Breadcrumb({ items }: { items: Crumb[] }) {
  const settings = await getSettings();
  let schema: object | undefined;
  try {
    const siteUrl = new URL(settings.site_url);
    if (siteUrl.protocol !== 'https:' && siteUrl.protocol !== 'http:') throw new Error('Invalid site URL');
    const crumbs = [{ label: 'Home', href: '/' }, ...items];
    schema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map((crumb, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: crumb.label,
        ...(index < crumbs.length - 1 ? { item: new URL(crumb.href || '/', siteUrl).toString() } : {}),
      })),
    };
  } catch {
    // A valid site URL is needed for Google's absolute breadcrumb item URLs.
  }
  const schemaJson = schema ? JSON.stringify(schema).replace(/</g, '\\u003c') : '';

  return (
    <>
      {schemaJson && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: schemaJson }} />}
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-nowrap items-center gap-1.5 overflow-hidden whitespace-nowrap text-xs text-slate-500 sm:text-sm">
          <li className="shrink-0">
            <Link href="/" className="flex items-center gap-1.5 font-medium hover:text-slate-900">
              <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 9.5 10 3l7 6.5V17a1 1 0 0 1-1 1h-3.5v-5h-5v5H4a1 1 0 0 1-1-1V9.5Z" />
              </svg>
              Home
            </Link>
          </li>
          {items.map((c, i) => {
            const last = i === items.length - 1;
            return (
              <li key={`${c.label}-${i}`} className={`flex items-center gap-1.5 ${last ? 'min-w-0' : 'shrink-0'}`}>
                <span aria-hidden="true" className="text-slate-300">›</span>
                {c.href && !last ? (
                  <Link href={c.href} className="font-medium hover:text-slate-900">{c.label}</Link>
                ) : (
                  <span className="truncate font-semibold text-slate-800" aria-current={last ? 'page' : undefined}>{c.label}</span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
