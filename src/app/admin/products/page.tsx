import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getAllProductsAdmin, getCategoriesAdmin } from '@/lib/data';
import { amazonConfigured } from '@/lib/amazon';
import { inr } from '@/lib/format';
import { paginate } from '@/lib/paginate';
import { bulkPricesAction, bulkProductsAction, refreshAmazonPricesAction } from '../actions';
import { AdminShell, Notice, PageHeader, btnPrimary, inputCls } from '../_components/ui';
import { Pagination } from '../_components/Pagination';
import { ConfirmSubmit } from '@/components/admin/ConfirmSubmit';
import { SelectAll } from '@/components/admin/SelectAll';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;

type SP = {
  q?: string; cat?: string; status?: string; sort?: string; page?: string;
  saved?: string; deleted?: string; prices?: string; amazon?: string; amazonerr?: string; bulk?: string; n?: string;
};

export default async function AdminProducts({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const [all, cats] = await Promise.all([getAllProductsAdmin(), getCategoriesAdmin()]);

  const q = (sp.q || '').toLowerCase().trim();
  let list = all.filter(
    (p) =>
      (!sp.cat || p.categorySlug === sp.cat) &&
      (!q || p.title.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || (p.asin || '').toLowerCase() === q) &&
      (!sp.status ||
        (sp.status === 'published' && p.isPublished) ||
        (sp.status === 'hidden' && !p.isPublished) ||
        (sp.status === 'noimage' && p.images.length === 0))
  );
  const sorters: Record<string, (a: (typeof all)[number], b: (typeof all)[number]) => number> = {
    title: (a, b) => a.title.localeCompare(b.title),
    'price-asc': (a, b) => a.currentPrice - b.currentPrice,
    'price-desc': (a, b) => b.currentPrice - a.currentPrice,
    score: (a, b) => b.score.totalScore - a.score.totalScore,
    updated: (a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)),
  };
  if (sp.sort && sorters[sp.sort]) list = [...list].sort(sorters[sp.sort]);

  const pg = paginate(list, sp.page, PAGE_SIZE);
  const keep = { q: sp.q, cat: sp.cat, status: sp.status, sort: sp.sort };
  const noImage = all.filter((p) => p.images.length === 0).length;

  const bulkMsg: Record<string, string> = {
    publish: 'published', hide: 'hidden', delete: 'deleted',
  };

  return (
    <AdminShell active="products">
      <PageHeader
        title={`Products (${all.length})`}
        subtitle="Click a product name to edit it. Tick products for bulk actions, or edit prices in the table and save."
        action={
          <div className="flex flex-wrap gap-2">
            <a href="/api/admin/export/products" className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50">
              ⬇ Export CSV
            </a>
            <Link href="/admin/products/import" className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50">
              Import from Amazon
            </Link>
            <Link href="/admin/products/new" className={btnPrimary}>+ Add product</Link>
          </div>
        }
      />
      {sp.saved && <Notice>Product saved.</Notice>}
      {sp.deleted && <Notice>Product deleted.</Notice>}
      {sp.bulk === 'none' && <Notice kind="error">Tick at least one product first.</Notice>}
      {sp.bulk && bulkMsg[sp.bulk] && <Notice>{sp.n} product(s) {bulkMsg[sp.bulk]}.</Notice>}
      {sp.amazon && <Notice>Amazon price refresh done: {sp.amazon} price(s) changed. Press again to check the next batch.</Notice>}
      {sp.amazonerr && <Notice kind="error">Amazon: {sp.amazonerr}</Notice>}
      {sp.prices && <Notice>{sp.prices} price(s) updated and recorded in price history.</Notice>}

      <form className="mb-4 flex flex-wrap gap-2" method="get">
        <input name="q" defaultValue={sp.q || ''} placeholder="Search title, brand or ASIN…" className={`${inputCls} !mt-0 max-w-xs`} />
        <select name="cat" defaultValue={sp.cat || ''} className={`${inputCls} !mt-0 max-w-[180px]`}>
          <option value="">All categories</option>
          {cats.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
        </select>
        <select name="status" defaultValue={sp.status || ''} className={`${inputCls} !mt-0 max-w-[170px]`}>
          <option value="">Any status</option>
          <option value="published">Published</option>
          <option value="hidden">Hidden</option>
          <option value="noimage">No image{noImage ? ` (${noImage})` : ''}</option>
        </select>
        <select name="sort" defaultValue={sp.sort || ''} className={`${inputCls} !mt-0 max-w-[170px]`}>
          <option value="">Newest first</option>
          <option value="updated">Recently updated</option>
          <option value="title">Name A–Z</option>
          <option value="price-asc">Price: low to high</option>
          <option value="price-desc">Price: high to low</option>
          <option value="score">Highest score</option>
        </select>
        <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white cursor-pointer">Apply</button>
        {(sp.q || sp.cat || sp.status || sp.sort) && (
          <Link href="/admin/products" className="self-center text-xs font-semibold text-slate-600 hover:underline">Reset</Link>
        )}
      </form>

      {all.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No products in the database yet. Add one, or go to the Dashboard and click “Import sample products”.
        </div>
      ) : (
        <form action={bulkPricesAction} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {/* bulk action bar */}
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
            <span className="text-xs font-bold text-slate-500">With selected:</span>
            <button type="submit" formAction={bulkProductsAction} name="op" value="publish" className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Publish</button>
            <button type="submit" formAction={bulkProductsAction} name="op" value="hide" className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">Hide</button>
            <ConfirmSubmit
              label="Delete"
              title="Delete selected products?"
              message="All ticked products and their price history will be permanently deleted. If you only want them off the site, use Hide instead."
              confirmLabel="Yes, delete them"
              formAction={bulkProductsAction}
              name="op"
              value="delete"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="w-10 p-3"><SelectAll /></th>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price ₹</th>
                  <th className="p-3">MRP ₹</th>
                  <th className="p-3">Score</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pg.items.length === 0 && (
                  <tr><td colSpan={7} className="p-8 text-center text-sm text-slate-500">No products match these filters.</td></tr>
                )}
                {pg.items.map((p) => (
                  <tr key={p.id} className={p.isPublished ? 'hover:bg-slate-50/60' : 'bg-slate-50 opacity-80'}>
                    <td className="p-3"><input type="checkbox" name="ids" value={p.id} className="h-4 w-4 accent-amber-500" /></td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {p.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.images[0]} alt="" className="h-11 w-11 shrink-0 rounded border border-slate-200 object-cover" />
                        ) : (
                          <div className="grid h-11 w-11 shrink-0 place-items-center rounded border border-dashed border-rose-300 text-[9px] font-bold text-rose-400">NO IMG</div>
                        )}
                        <div className="min-w-0">
                          <Link href={`/admin/products/${p.id}`} className="block max-w-[320px] truncate font-semibold text-slate-900 hover:text-amber-700 hover:underline" title={p.title}>
                            {p.title}
                          </Link>
                          <p className="text-[11px] text-slate-500">
                            {p.brand}
                            {p.badge && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">{p.badge}</span>}
                            {p.isEditorPick && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800">OUR PICK</span>}
                            {!p.isPublished && <span className="ml-2 rounded bg-slate-300 px-1.5 py-0.5 font-bold text-slate-700">HIDDEN</span>}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-slate-600">{p.categoryName}</td>
                    <td className="p-3">
                      <input type="hidden" name={`old_${p.id}`} value={p.currentPrice} />
                      <input type="number" name={`price_${p.id}`} defaultValue={p.currentPrice} className="w-24 rounded border border-slate-300 px-2 py-1" />
                    </td>
                    <td className="p-3">
                      <input type="hidden" name={`oldmrp_${p.id}`} value={p.mrp} />
                      <input type="number" name={`mrp_${p.id}`} defaultValue={p.mrp} className="w-24 rounded border border-slate-300 px-2 py-1" />
                    </td>
                    <td className="p-3 font-bold text-emerald-700">{p.score.totalScore}</td>
                    <td className="space-x-3 whitespace-nowrap p-3 text-right text-xs font-bold">
                      <Link href={`/admin/products/${p.id}`} className="text-slate-800 hover:underline">Edit</Link>
                      <Link href={`/admin/products/new?from=${p.id}`} className="text-slate-500 hover:underline">Duplicate</Link>
                      <Link href={`/${p.categorySlug}/${p.slug}`} target="_blank" className="text-amber-700 hover:underline">View ↗</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Prices changed here are saved for the products on this page. Total value shown: {inr(pg.items.reduce((s, p) => s + p.currentPrice, 0))}</p>
            <button type="submit" className={btnPrimary}>Save price changes</button>
          </div>
        </form>
      )}

      <Pagination page={pg.page} pages={pg.pages} total={pg.total} size={PAGE_SIZE} basePath="/admin/products" params={keep} />

      {all.length > 0 && amazonConfigured() && (
        <form action={refreshAmazonPricesAction} className="mt-4">
          <button type="submit" className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
            Refresh prices from Amazon (next 50 products)
          </button>
        </form>
      )}
    </AdminShell>
  );
}
