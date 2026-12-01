import { cookies } from 'next/headers';
import { getAllProducts } from '@/lib/data';
import { INITIAL_CATEGORIES } from '@/lib/seed-data';
import { loginAdmin, logoutAdmin, saveProductAction, deleteProductAction } from './actions';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const cookieStore = await cookies();
  const isLoggedIn = cookieStore.get('kitchenflix_admin_session')?.value === 'authenticated';

  if (!isLoggedIn) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-2xl font-extrabold text-slate-900">KitchenFlix Admin Login</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter your admin password to add, edit, or delete appliances in your Hostinger MySQL database.
        </p>
        <form
          action={async (fd) => {
            'use server';
            await loginAdmin(fd);
          }}
          className="mt-6 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700">Admin Password</label>
            <input
              type="password"
              name="password"
              required
              placeholder="Enter ADMIN_PASSWORD"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            Sign In to Dashboard
          </button>
        </form>
      </div>
    );
  }

  const { edit } = await searchParams;
  const products = await getAllProducts();
  const editingProduct = edit ? products.find((p) => p.slug === edit) : undefined;

  return (
    <div className="space-y-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">KitchenFlix Product Manager</h1>
          <p className="text-sm text-slate-600">
            Changes save directly to your Hostinger MySQL database and update the live site immediately.
          </p>
        </div>
        <form action={logoutAdmin}>
          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Log Out
          </button>
        </form>
      </div>

      {/* Add / Edit Product Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-xs">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-slate-900">
            {editingProduct ? `Editing: ${editingProduct.title}` : 'Add New Appliance'}
          </h2>
          {editingProduct && (
            <a href="/admin" className="text-xs font-semibold text-amber-700 hover:underline">
              + Cancel Edit / Add New
            </a>
          )}
        </div>

        <form action={saveProductAction} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {editingProduct?.id && <input type="hidden" name="id" value={editingProduct.id} />}
          {editingProduct?.slug && <input type="hidden" name="slug" value={editingProduct.slug} />}

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Product Title *</label>
            <input
              name="title"
              required
              defaultValue={editingProduct?.title || ''}
              placeholder="e.g. Philips NA120/00 4.2L Air Fryer"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Brand *</label>
            <input
              name="brand"
              required
              defaultValue={editingProduct?.brand || ''}
              placeholder="e.g. Philips, Sujata, LG"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Category *</label>
            <select
              name="categorySlug"
              defaultValue={editingProduct?.categorySlug || 'air-fryers'}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 bg-white"
            >
              {INITIAL_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.groupName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Current Price (₹) *</label>
            <input
              type="number"
              name="currentPrice"
              required
              defaultValue={editingProduct?.currentPrice || ''}
              placeholder="4529"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Previous Price (₹) — for Price Drop badge
            </label>
            <input
              type="number"
              name="previousPrice"
              defaultValue={editingProduct?.previousPrice || ''}
              placeholder="4999"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">MRP (₹)</label>
            <input
              type="number"
              name="mrp"
              defaultValue={editingProduct?.mrp || ''}
              placeholder="5995"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Amazon Affiliate URL *</label>
            <input
              type="url"
              name="affiliateUrl"
              required
              defaultValue={editingProduct?.affiliateUrl || ''}
              placeholder="https://www.amazon.in/dp/...?tag=kitchenflix-21"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Amazon Rating (e.g. 4.4)</label>
            <input
              name="amazonRating"
              defaultValue={editingProduct?.amazonRating || '4.4'}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Review Count</label>
            <input
              type="number"
              name="amazonReviewCount"
              defaultValue={editingProduct?.amazonReviewCount || 500}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          {/* 5 Score Inputs */}
          <div className="md:col-span-2 rounded-xl bg-slate-50 p-4 border border-slate-200">
            <p className="text-xs font-bold text-slate-800 mb-3">
              Indian Kitchen Score™ Sub-Scores (0 to 100)
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] text-slate-600">Cooking Fit (35%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  name="indianCookingFit"
                  defaultValue={editingProduct?.score.indianCookingFit || 90}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Space Fit (20%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  name="spaceFit"
                  defaultValue={editingProduct?.score.spaceFit || 88}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Power/Voltage (20%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  name="powerVoltage"
                  defaultValue={editingProduct?.score.powerVoltage || 88}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Service (15%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  name="serviceWarranty"
                  defaultValue={editingProduct?.score.serviceWarranty || 90}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-600">Value (10%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  name="valueForMoney"
                  defaultValue={editingProduct?.score.valueForMoney || 90}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
            </div>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Expert Verdict *</label>
            <input
              name="verdict"
              required
              defaultValue={editingProduct?.verdict || ''}
              placeholder="One-sentence summary of who should buy this model..."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Specs (One per line as Key: Value)
            </label>
            <textarea
              name="specs"
              rows={3}
              defaultValue={
                editingProduct
                  ? Object.entries(editingProduct.specs)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join('\n')
                  : 'Capacity: 4.2 Litres\nWattage: 1500W\nWarranty: 2 Years'
              }
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Pros (One per line)</label>
            <textarea
              name="pros"
              rows={3}
              defaultValue={editingProduct?.pros.join('\n') || ''}
              placeholder="Fits 4-5 samosas&#10;Pan-India service"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Cons (One per line)</label>
            <textarea
              name="cons"
              rows={2}
              defaultValue={editingProduct?.cons.join('\n') || ''}
              placeholder="Manual timer dial"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div className="flex items-center gap-2 pt-4">
            <input
              type="checkbox"
              id="isEditorPick"
              name="isEditorPick"
              defaultChecked={editingProduct?.isEditorPick || false}
              className="h-4 w-4 rounded border-slate-300"
            />
            <label htmlFor="isEditorPick" className="text-xs font-semibold text-slate-800">
              Feature as &quot;Our Pick&quot; on Homepage
            </label>
          </div>

          <div className="md:col-span-2 pt-2">
            <button
              type="submit"
              className="rounded-xl bg-amber-500 px-6 py-3 text-sm font-extrabold text-slate-950 hover:bg-amber-400 transition"
            >
              {editingProduct ? 'Update Product in Database' : 'Save Product to Database'}
            </button>
          </div>
        </form>
      </section>

      {/* Existing Products Table */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-lg font-bold text-slate-900">
            Saved Products ({products.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price</th>
                <th className="p-4">Score</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.slug}>
                  <td className="p-4 font-semibold text-slate-900">
                    {p.title}
                    {p.isEditorPick && (
                      <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                        OUR PICK
                      </span>
                    )}
                  </td>
                  <td className="p-4 text-slate-600">{p.categoryName}</td>
                  <td className="p-4 font-bold">₹{p.currentPrice.toLocaleString('en-IN')}</td>
                  <td className="p-4 text-emerald-700 font-bold">{p.score.totalScore}/100</td>
                  <td className="p-4 text-right space-x-3">
                    <a
                      href={`/admin?edit=${p.slug}`}
                      className="text-xs font-bold text-slate-700 hover:underline"
                    >
                      Edit
                    </a>
                    {p.id && (
                      <form action={deleteProductAction} className="inline">
                        <input type="hidden" name="id" value={p.id} />
                        <button
                          type="submit"
                          className="text-xs font-bold text-rose-600 hover:underline"
                        >
                          Delete
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
