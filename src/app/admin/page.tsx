import Link from 'next/link';
import { isAdmin, adminConfigured } from '@/lib/auth';
import { probeSchema } from '@/lib/schema-sql';
import { amazonConfigured } from '@/lib/amazon';
import { getAllProductsAdmin, getPosts } from '@/lib/data';
import { countMediaMissingAlt } from '@/lib/media';
import { fmtDate } from '@/lib/format';
import { loginAction, updateDatabaseAction, importSampleDataAction } from './actions';
import { AdminShell, Card, Notice, PageHeader, btnGhost, btnPrimary, inputCls } from './_components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; db?: string; msg?: string }>;
}) {
  const sp = await searchParams;

  if (!(await isAdmin())) {
    return (
      <div className="mx-auto mt-16 max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-2xl font-extrabold text-slate-900">KitchenFlix Admin</h1>
        <p className="mt-1 text-sm text-slate-600">Enter your admin password to manage the site.</p>
        {!adminConfigured() && (
          <Notice kind="error">ADMIN_PASSWORD is not set in Hostinger environment variables, so login is disabled.</Notice>
        )}
        {sp.error === 'password' && <Notice kind="error">Incorrect admin password.</Notice>}
        <form action={loginAction} className="mt-6 space-y-4">
          <input type="password" name="password" required placeholder="ADMIN_PASSWORD" className={inputCls} />
          <button type="submit" className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer">
            Sign in
          </button>
        </form>
      </div>
    );
  }

  const hasDb = Boolean(process.env.DATABASE_URL);
  const status = hasDb ? await probeSchema() : [];
  const allOk = status.length > 0 && status.every((s) => s.ok);
  const count = (t: string) => status.find((s) => s.table === t)?.count ?? 0;

  // things that need attention + recent work
  const [products, posts, missingAlt] = allOk
    ? await Promise.all([getAllProductsAdmin(), getPosts({ includeDrafts: true }), countMediaMissingAlt()])
    : [[], [], 0];
  const hidden = products.filter((p) => !p.isPublished).length;
  const noImage = products.filter((p) => p.images.length === 0).length;
  const drafts = posts.filter((p) => !p.isPublished).length;
  const attention = [
    { n: noImage, text: 'products have no image', href: '/admin/products?status=noimage' },
    { n: hidden, text: 'products are hidden from the site', href: '/admin/products?status=hidden' },
    { n: drafts, text: 'blog posts are still drafts', href: '/admin/posts?status=draft' },
    { n: missingAlt, text: 'images have no alt text (SEO)', href: '/admin/media' },
  ].filter((a) => a.n > 0);
  const recentProducts = [...products].sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, 5);
  const recentPosts = posts.slice(0, 5);

  const tiles = [
    { label: 'Products', value: count('products'), href: '/admin/products' },
    { label: 'Categories', value: count('categories'), href: '/admin/categories' },
    { label: 'Blog posts', value: count('posts'), href: '/admin/posts' },
    { label: 'Pages', value: count('pages'), href: '/admin/pages' },
    { label: 'Images', value: count('media'), href: '/admin/media' },
  ];

  return (
    <AdminShell active="dashboard">
      <PageHeader title="Dashboard" subtitle="Manage everything on KitchenFlix.in from here." />

      {sp.db === 'ok' && <Notice>Database updated. All tables and columns are ready.</Notice>}
      {sp.db === 'sample' && <Notice>Sample categories and products imported.</Notice>}
      {sp.db === 'error' && <Notice kind="error">Database update problem: {sp.msg}</Notice>}
      {!hasDb && <Notice kind="error">DATABASE_URL is not set. Add it in Hostinger environment variables.</Notice>}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-xl border border-slate-200 bg-white p-4 hover:border-slate-400">
            <p className="text-2xl font-extrabold text-slate-900">{t.value}</p>
            <p className="text-xs font-semibold text-slate-500">{t.label}</p>
          </Link>
        ))}
      </div>

      {allOk && (
        <div className="mb-5 flex flex-wrap gap-2">
          <Link href="/admin/products/new" className={btnPrimary}>+ Product</Link>
          <Link href="/admin/products/import" className={btnGhost}>Import from Amazon</Link>
          <Link href="/admin/posts/new" className={btnGhost}>+ Blog post</Link>
          <Link href="/admin/pages/new" className={btnGhost}>+ Page</Link>
          <Link href="/admin/media" className={btnGhost}>Upload images</Link>
        </div>
      )}

      {allOk && (
        <div className="mb-5 grid gap-5 lg:grid-cols-3">
          <Card title="Needs attention">
            {attention.length === 0 ? (
              <p className="text-sm font-semibold text-emerald-700">✓ Everything looks good.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {attention.map((a) => (
                  <li key={a.text}>
                    <Link href={a.href} className="flex items-center gap-2 text-slate-700 hover:text-amber-700">
                      <span className="grid h-7 min-w-7 place-items-center rounded-full bg-amber-100 px-2 text-xs font-extrabold text-amber-800">{a.n}</span>
                      <span className="hover:underline">{a.text}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Recently updated products">
            {recentProducts.length === 0 ? <p className="text-sm text-slate-500">No products yet.</p> : (
              <ul className="space-y-2 text-sm">
                {recentProducts.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <Link href={`/admin/products/${p.id}`} className="truncate font-medium text-slate-800 hover:text-amber-700 hover:underline" title={p.title}>{p.title}</Link>
                    <span className="shrink-0 text-xs text-slate-400">{fmtDate(p.updatedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Latest blog posts">
            {recentPosts.length === 0 ? <p className="text-sm text-slate-500">No posts yet.</p> : (
              <ul className="space-y-2 text-sm">
                {recentPosts.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-2">
                    <Link href={`/admin/posts/${p.id}`} className="truncate font-medium text-slate-800 hover:text-amber-700 hover:underline" title={p.title}>
                      {p.title}
                    </Link>
                    <span className={`shrink-0 text-xs ${p.isPublished ? 'text-slate-400' : 'font-bold text-amber-700'}`}>{p.isPublished ? fmtDate(p.publishedAt) : 'Draft'}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Database">
          <ul className="mb-4 space-y-1 text-sm">
            {status.map((s) => (
              <li key={s.table} className="flex items-center justify-between">
                <span className="font-mono text-xs">{s.table}</span>
                <span className={s.ok ? 'text-emerald-700' : 'text-rose-700'}>
                  {s.ok ? `OK · ${s.count} rows` : s.note || 'missing'}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <form action={updateDatabaseAction}>
              <button type="submit" className={btnPrimary}>
                {allOk ? 'Re-check database' : 'Update database (create missing tables)'}
              </button>
            </form>
            {count('products') === 0 && (
              <form action={importSampleDataAction}>
                <button type="submit" className={btnGhost}>Import sample products</button>
              </form>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            One click creates every table and column this admin needs, so you do not need phpMyAdmin. It is safe to press again.
          </p>
        </Card>

        <Card title="Amazon API">
          <p className="text-sm text-slate-700">
            Status:{' '}
            {amazonConfigured() ? <b className="text-emerald-700">credentials found</b> : <b className="text-slate-500">not connected</b>}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Link/ASIN import works without it. Name search, auto title/image/price and “Refresh prices” need Amazon Creators API credentials
            (env: AMAZON_CREDENTIAL_ID, AMAZON_CREDENTIAL_SECRET, AMAZON_CREDENTIAL_VERSION).
          </p>
          <Link href="/admin/products/import" className="mt-3 inline-block text-xs font-bold text-amber-700 hover:underline">Import a product →</Link>
        </Card>

        <Card title="What you can manage here">
          <ul className="space-y-2 text-sm text-slate-700">
            <li><b>Products</b>: prices (bulk update), Amazon + Flipkart links, scores, pros/cons, FAQs, images, badges (Best Overall / Best Value…).</li>
            <li><b>Categories</b>: names, order, intro text, FAQs, SEO text.</li>
            <li><b>Blog / Guides</b>: write posts in simple Markdown, add product cards with <code className="rounded bg-slate-100 px-1">[[product:slug]]</code>.</li>
            <li><b>Pages</b>: About, Methodology, Contact, Privacy, Affiliate disclosure and any new page.</li>
            <li><b>Images</b>: upload product and blog pictures.</li>
            <li><b>Site settings</b>: homepage text, banner, WhatsApp link, Amazon tag, reviewer box, analytics.</li>
          </ul>
        </Card>
      </div>
    </AdminShell>
  );
}
