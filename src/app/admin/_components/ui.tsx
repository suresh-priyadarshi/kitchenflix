import Link from 'next/link';
import { logoutAction } from '../actions';

export const inputCls =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-slate-900';
export const btnPrimary =
  'rounded-xl bg-amber-500 px-6 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-400 transition cursor-pointer';
export const btnGhost =
  'rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer';
export const btnDanger =
  'rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer';

const NAV = [
  { key: 'dashboard', href: '/admin', label: 'Dashboard' },
  { key: 'products', href: '/admin/products', label: 'Products' },
  { key: 'categories', href: '/admin/categories', label: 'Categories' },
  { key: 'posts', href: '/admin/posts', label: 'Blog / Guides' },
  { key: 'pages', href: '/admin/pages', label: 'Pages' },
  { key: 'media', href: '/admin/media', label: 'Images' },
  { key: 'settings', href: '/admin/settings', label: 'Site settings' },
];

export function AdminShell({ active, children }: { active: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-slate-200 bg-white md:min-h-screen md:w-56 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-3 md:block">
          <Link href="/admin" className="text-lg font-extrabold tracking-tight">
            Kitchen<span className="text-amber-600">Flix</span> <span className="text-xs font-semibold text-slate-400">admin</span>
          </Link>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-2 pb-2 md:flex-col md:pb-4">
          {NAV.map((n) => (
            <Link
              key={n.key}
              href={n.href}
              className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${
                active === n.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {n.label}
            </Link>
          ))}
          <a href="/" target="_blank" className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50">
            View site ↗
          </a>
          <form action={logoutAction}>
            <button type="submit" className="w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm font-semibold text-slate-500 hover:bg-slate-100 cursor-pointer">
              Log out
            </button>
          </form>
        </nav>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-600">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Notice({ kind = 'ok', children }: { kind?: 'ok' | 'error'; children: React.ReactNode }) {
  return (
    <div
      className={`mb-5 rounded-lg border px-4 py-3 text-sm font-medium ${
        kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'
      }`}
    >
      {children}
    </div>
  );
}

export function Card({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:p-6">
      {title && <h2 className="mb-4 text-base font-bold text-slate-900">{title}</h2>}
      {children}
    </section>
  );
}

export function Field({
  label,
  help,
  full,
  children,
}: {
  label: string;
  help?: string;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={full ? 'md:col-span-2' : ''}>
      <label className="block text-xs font-semibold text-slate-700">{label}</label>
      {children}
      {help && <p className="mt-1 text-[11px] text-slate-500">{help}</p>}
    </div>
  );
}

export function Check({ name, label, defaultChecked }: { name: string; label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 pt-5 text-xs font-semibold text-slate-800">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="h-4 w-4 rounded border-slate-300" />
      {label}
    </label>
  );
}

export const ERROR_TEXT: Record<string, string> = {
  required: 'Title and brand are required.',
  title: 'Title is required.',
  name: 'Name is required.',
  price: 'Current price is required.',
  link: 'Add an Amazon link or an ASIN.',
  slug: 'That URL slug is already used. Choose a different one.',
  reserved: 'That address is already used by the site, a page or a category. Choose a different one.',
};

// Save bar that stays at the bottom of long edit forms.
export function StickyBar({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 flex flex-wrap items-center gap-3 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur-xs md:-mx-8 md:px-8">
      {children}
    </div>
  );
}
