import Link from 'next/link';
import { WhatsAppIcon } from './WhatsAppIcon';

const pill =
  'inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-700 transition hover:border-amber-400 hover:bg-amber-50 hover:text-amber-800';
const heading = 'mb-3 text-xs font-extrabold uppercase tracking-wider text-slate-400';
const link = 'text-sm text-slate-600 transition hover:text-amber-700';

export function SiteFooter({
  siteName,
  about,
  email,
  whatsappUrl,
  affiliate,
  pages,
  budgetLinks,
}: {
  siteName: string;
  about: string;
  email: string;
  whatsappUrl: string;
  affiliate: string;
  pages: { slug: string; title: string }[];
  budgetLinks: { label: string; url: string }[];
}) {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-10 md:py-12">
        <div className={`grid gap-10 lg:gap-12 ${budgetLinks.length > 0 ? 'lg:grid-cols-[1.2fr_1.6fr_1fr]' : 'lg:grid-cols-[1.4fr_1fr]'}`}>
          {/* brand */}
          <div>
            <Link href="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-slate-900">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500 text-lg font-black text-slate-950">{siteName.charAt(0)}</span>
              {siteName}
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed">{about}</p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              {email && (
                <a href={`mailto:${email}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:border-slate-400">
                  <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
                    <path d="m3 6 7 5 7-5" />
                  </svg>
                  {email}
                </a>
              )}
              {whatsappUrl && (
                <a href={whatsappUrl} target="_blank" rel="noopener" className="inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-3.5 py-2 text-sm font-bold text-white hover:bg-[#1ebe5b]">
                  <WhatsAppIcon size={16} /> Deal alerts
                </a>
              )}
            </div>
          </div>

          {/* popular budgets */}
          {budgetLinks.length > 0 && (
            <div>
              <h3 className={heading}>Popular budgets</h3>
              <ul className="flex flex-wrap gap-2">
                {budgetLinks.map((l) => (
                  <li key={l.url}><Link href={l.url} className={pill}>{l.label}</Link></li>
                ))}
              </ul>
            </div>
          )}

          {/* links */}
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-1">
            <div>
              <h3 className={heading}>Explore</h3>
              <ul className="space-y-2.5">
                <li><Link href="/blog" className={link}>Buying guides</Link></li>
                <li><Link href="/compare" className={link}>Compare products</Link></li>
                <li><Link href="/#price-drops" className={link}>Price drops</Link></li>
              </ul>
            </div>
            {pages.length > 0 && (
              <div>
                <h3 className={heading}>Company</h3>
                <ul className="space-y-2.5">
                  {pages.map((p) => (
                    <li key={p.slug}><Link href={`/${p.slug}`} className={link}>{p.title}</Link></li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6">
          {affiliate && <p className="rounded-xl bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900">{affiliate}</p>}
          <div className="mt-4 flex flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} {siteName}. All rights reserved.</p>
            <a href="#" className="font-semibold text-slate-600 hover:text-amber-700">↑ Back to top</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
