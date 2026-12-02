import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getAllProductsAdmin, getCategoriesAdmin } from '@/lib/data';
import { inr } from '@/lib/format';
import { amazonConfigured } from '@/lib/amazon';
import { bulkPricesAction, refreshAmazonPricesAction } from '../actions';
import { AdminShell, Notice, PageHeader, btnPrimary, inputCls } from '../_components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminProducts({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cat?: string; saved?: string; deleted?: string; prices?: string; amazon?: string; amazonerr?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const [all, cats] = await Promise.all([getAllProductsAdmin(), getCategoriesAdmin()]);

  const q = (sp.q || '').toLowerCase().trim();
  const list = all.filter(
    (p) =>
      (!sp.cat || p.categorySlug === sp.cat) &&
      (!q || p.title.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q))
  );

  return (
    <AdminShell active="products">
      <PageHeader
        title={`Products (${all.length})`}
        subtitle="Edit prices of many products at once below, or open a product for full details."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/admin/products/import" className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50">
              Import from Amazon
            </Link>
            <Link href="/admin/products/new" className={btnPrimary}>
              + Add product
            </Link>
          </div>
        }
      />
      {sp.saved && <Notice>Product saved.</Notice>}
      {sp.deleted && <Notice>Product deleted.</Notice>}
      {sp.amazon && <Notice>Amazon price refresh done: {sp.amazon} price(s) changed. Press again to check the next batch.</Notice>}
      {sp.amazonerr && <Notice kind="error">Amazon: {sp.amazonerr}</Notice>}
      {sp.prices && <Notice>{sp.prices} price(s) updated and recorded in price history.</Notice>}

      <form className="mb-4 flex flex-wrap gap-2" method="get">
        <input name="q" defaultValue={sp.q || ''} placeholder="Search title or brand…" className={`${inputCls} !mt-0 max-w-xs`} />
        <select name="cat" defaultValue={sp.cat || ''} className={`${inputCls} !mt-0 max-w-[200px]`}>
          <option value="">All categories</option>
          {cats.map((c) => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
        <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white cursor-pointer">Filter</button>
      </form>

      {all.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
          No products in the database yet. Add one, or go to the Dashboard and click “Import sample products”.
        </div>
      ) : (
        <form action={bulkPricesAction} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price ₹</th>
                  <th className="p-3">MRP ₹</th>
                  <th className="p-3">Score</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((p) => (
                  <tr key={p.id} className={p.isPublished ? '' : 'bg-slate-50 opacity-70'}>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        {p.images[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.images[0]} alt="" className="h-10 w-10 rounded border border-slate-200 object-cover" />
                        ) : (
                          <div className="h-10 w-10 rounded border border-dashed border-slate-300" />
                        )}
                        <div>
                          <p className="font-semibold text-slate-900">{p.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {p.brand}
                            {p.badge && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-bold text-amber-800">{p.badge}</span>}
                            {p.isEditorPick && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-800">OUR PICK</span>}
                            {!p.isPublished && <span className="ml-2 rounded bg-slate-200 px-1.5 py-0.5 font-bold text-slate-700">HIDDEN</span>}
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
                    <td className="space-x-3 p-3 text-right text-xs font-bold">
                      <Link href={`/admin/products/${p.id}`} className="text-slate-800 hover:underline">Edit</Link>
                      <Link href={`/admin/products/new?from=${p.id}`} className="text-slate-500 hover:underline">Duplicate</Link>
                      <Link href={`/${p.categorySlug}/${p.slug}`} target="_blank" className="text-amber-700 hover:underline">View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 p-4">
            <p className="text-xs text-slate-500">Showing {list.length} of {all.length}. Current total value shown: {inr(list.reduce((s, p) => s + p.currentPrice, 0))}</p>
            <button type="submit" className={btnPrimary}>Save all price changes</button>
          </div>
        </form>
      )}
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
