'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SearchModal } from './SearchModal';
import { CategoryIcon } from './CategoryIcon';
import type { ProductRecord } from '@/lib/types';

export interface NavGroup {
  name: string;
  items: { slug: string; name: string; count: number; icon: string; iconSvg: string }[];
}

const GROUP_ICON: Record<string, string> = { Cooking: '🍳', Kitchen: '🍽️', Home: '🏠' };

const LINKS = [
  { href: '/compare', label: 'Compare', icon: '⚖️', desc: 'Models side by side' },
  { href: '/blog', label: 'Guides', icon: '📘', desc: 'Buying guides & comparisons' },
  { href: '/#price-drops', label: 'Price Drops', icon: '🏷️', desc: 'Cheaper than last week' },
];

const Chevron = ({ open }: { open?: boolean }) => (
  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true">
    <path d="M2.5 4.5 6 8l3.5-3.5" />
  </svg>
);

export function SiteHeader({
  siteName,
  groups,
  products,
  whatsappUrl,
}: {
  siteName: string;
  groups: NavGroup[];
  products: ProductRecord[];
  whatsappUrl: string;
}) {
  const pathname = usePathname();
  const [mega, setMega] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(groups[0]?.name ?? null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const [namePre, ...nameRest] = siteName.split('.');

  // close everything when the page changes
  useEffect(() => {
    setMega(false);
    setDrawer(false);
  }, [pathname]);

  // Escape key + click outside (desktop menu)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMega(false);
        setDrawer(false);
      }
    };
    const onClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setMega(false);
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, []);

  // lock page scroll while the mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [drawer]);

  const openMega = () => {
    if (timer.current) clearTimeout(timer.current);
    setMega(true);
  };
  const closeMegaSoon = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMega(false), 160);
  };

  const isActive = (href: string) => !href.includes('#') && (pathname === href || pathname.startsWith(href + '/'));
  const linkCls = (active: boolean) =>
    `relative rounded-lg px-3 py-2 text-sm font-semibold transition ${
      active ? 'bg-amber-50 text-amber-800' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  const Logo = () => (
    <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-amber-500 text-base font-black text-slate-950">{siteName.charAt(0)}</span>
      <span>
        {nameRest.length ? (
          <>
            {namePre}
            <span className="text-amber-600">.{nameRest.join('.')}</span>
          </>
        ) : (
          namePre
        )}
      </span>
    </Link>
  );

  const cols = Math.min(Math.max(groups.length, 1), 4);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-4">
          <div className="flex items-center gap-4 lg:gap-8">
            <Logo />

            {/* ---------- desktop menu ---------- */}
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              <div ref={navRef} className="relative" onMouseEnter={openMega} onMouseLeave={closeMegaSoon}>
                <button
                  type="button"
                  aria-expanded={mega}
                  onClick={() => setMega((v) => !v)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition cursor-pointer ${
                    mega ? 'bg-slate-100 text-slate-900' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  Categories <Chevron open={mega} />
                </button>

                {mega && (
                  <div className="absolute left-0 top-full z-50 pt-3">
                    <div className="w-[min(880px,92vw)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                      <div className="grid gap-x-8 gap-y-6 p-6" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                        {groups.map((g) => (
                          <div key={g.name}>
                            <p className="mb-2 flex items-center gap-2 border-b border-slate-100 pb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                              <span className="text-base normal-case">{GROUP_ICON[g.name] || '🛒'}</span>
                              {g.name}
                            </p>
                            <ul className="space-y-0.5">
                              {g.items.map((c) => (
                                <li key={c.slug}>
                                  <Link
                                    href={`/${c.slug}`}
                                    className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-amber-50 hover:text-amber-800"
                                  >
                                    <span className="flex items-center gap-2.5">
                                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-700">
                                        <CategoryIcon emoji={c.icon} svg={c.iconSvg} size={18} />
                                      </span>
                                      {c.name}
                                    </span>
                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{c.count}</span>
                                  </Link>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-6 py-3 text-sm">
                        <span className="font-medium text-slate-600">Not sure what to buy?</span>
                        <div className="flex gap-5 font-bold">
                          <Link href="/compare" className="text-slate-800 hover:text-amber-700">⚖️ Compare models →</Link>
                          <Link href="/#price-drops" className="text-slate-800 hover:text-amber-700">🏷️ Price drops →</Link>
                          <Link href="/blog" className="text-slate-800 hover:text-amber-700">📘 Guides →</Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {LINKS.map((l) => (
                <Link key={l.href} href={l.href} className={linkCls(isActive(l.href))}>
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <SearchModal products={products} />
            <button
              type="button"
              aria-label="Open menu"
              aria-expanded={drawer}
              onClick={() => setDrawer(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50 md:hidden cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M3 5h14M3 10h14M3 15h14" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* ---------- mobile drawer (outside <header> so it always covers the full screen) ---------- */}
      {drawer && (
        <div className="fixed inset-0 z-[60] md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="kf-fade absolute inset-0 bg-slate-900/55" onClick={() => setDrawer(false)} />
          <aside className="kf-slide absolute right-0 top-0 flex h-full w-[88%] max-w-sm flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <Logo />
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setDrawer(false)}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700 cursor-pointer"
              >
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M4 4l10 10M14 4 4 14" />
                </svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">Shop by category</p>
              <div className="space-y-2">
                {groups.map((g) => {
                  const open = openGroup === g.name;
                  return (
                    <div key={g.name} className="overflow-hidden rounded-xl border border-slate-200">
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setOpenGroup(open ? null : g.name)}
                        className="flex w-full items-center justify-between bg-slate-50 px-3 py-3 text-left text-sm font-bold text-slate-900 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <span className="text-lg">{GROUP_ICON[g.name] || '🛒'}</span>
                          {g.name}
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500">{g.items.length}</span>
                        </span>
                        <Chevron open={open} />
                      </button>
                      {open && (
                        <ul className="grid grid-cols-2 gap-2 p-3">
                          {g.items.map((c) => (
                            <li key={c.slug}>
                              <Link
                                href={`/${c.slug}`}
                                onClick={() => setDrawer(false)}
                                className="block rounded-lg border border-slate-200 px-3 py-2.5 transition hover:border-amber-400 hover:bg-amber-50"
                              >
                                <span className="flex items-center gap-2">
                                  <CategoryIcon emoji={c.icon} svg={c.iconSvg} size={30} className="text-slate-700" />
                                  <span className="min-w-0">
                                    <span className="block text-[13px] font-semibold leading-snug text-slate-900">{c.name}</span>
                                    <span className="text-[11px] text-slate-500">{c.count} items</span>
                                  </span>
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="mb-2 mt-6 text-xs font-extrabold uppercase tracking-wider text-slate-400">Explore</p>
              <ul className="space-y-2">
                {LINKS.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setDrawer(false)}
                      className={`flex items-center gap-3 rounded-xl border p-3 transition ${
                        isActive(l.href) ? 'border-amber-300 bg-amber-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-amber-100 text-lg">{l.icon}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-bold text-slate-900">{l.label}</span>
                        <span className="block truncate text-xs text-slate-500">{l.desc}</span>
                      </span>
                      <span className="text-slate-400">›</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {whatsappUrl && (
              <div className="border-t border-slate-100 p-4">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener"
                  className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-500"
                >
                  💬 Get deal alerts on WhatsApp
                </a>
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
