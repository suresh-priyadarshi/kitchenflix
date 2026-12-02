import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getAllProductsAdmin } from '@/lib/data';
import { amazonConfigured, asinFromInput, searchItems, type AmazonItem } from '@/lib/amazon';
import { inr } from '@/lib/format';
import { AdminShell, Card, Notice, PageHeader, btnPrimary, inputCls } from '../../_components/ui';

export const dynamic = 'force-dynamic';

export default async function ImportFromAmazon({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q || '').trim();
  const configured = amazonConfigured();
  const existing = await getAllProductsAdmin();

  if (q) {
    const asin = await asinFromInput(q);
    if (asin) {
      const found = existing.find((p) => p.asin?.toUpperCase() === asin);
      if (found) redirect(`/admin/products/${found.id}?exists=1`);
      redirect(`/admin/products/new?asin=${asin}`);
    }
  }

  let results: AmazonItem[] = [];
  let error = '';
  if (q && configured) {
    try {
      results = await searchItems(q);
    } catch (e) {
      error = (e as Error).message;
    }
  }

  return (
    <AdminShell active="products">
      <PageHeader
        title="Import product from Amazon"
        subtitle="Paste an amazon.in product link or ASIN. With the Amazon API connected you can also search by name."
        action={<Link href="/admin/products" className="text-xs font-semibold text-slate-600 hover:underline">← All products</Link>}
      />

      <Card>
        <form method="get" className="flex flex-wrap gap-3">
          <input
            name="q"
            defaultValue={q}
            autoFocus
            placeholder="amazon.in link, amzn.in short link, ASIN (B09B2SBHQK) or product name"
            className={`${inputCls} !mt-0 min-w-[260px] flex-1`}
          />
          <button className={btnPrimary}>Find / Import</button>
        </form>
        <ul className="mt-4 space-y-1 text-xs text-slate-600">
          <li><b>Link or ASIN:</b> works always. The ASIN and your affiliate link are filled in automatically.</li>
          <li><b>Name search, title, brand, images and price:</b> need the Amazon Creators API ({configured ? <span className="font-bold text-emerald-700">connected</span> : <span className="font-bold text-rose-700">not connected</span>}).</li>
        </ul>
      </Card>

      {!configured && q && (
        <div className="mt-5">
          <Notice kind="error">
            Name search needs the Amazon Creators API. Add AMAZON_CREDENTIAL_ID, AMAZON_CREDENTIAL_SECRET and AMAZON_CREDENTIAL_VERSION in Hostinger environment variables. Until then, paste the product link or ASIN instead.
          </Notice>
        </div>
      )}
      {error && <div className="mt-5"><Notice kind="error">{error}</Notice></div>}
      {q && configured && !error && results.length === 0 && (
        <div className="mt-5"><Notice kind="error">No results for “{q}”.</Notice></div>
      )}

      {results.length > 0 && (
        <div className="mt-5 space-y-3">
          {results.map((r) => {
            const have = existing.find((p) => p.asin?.toUpperCase() === r.asin);
            return (
              <div key={r.asin} className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
                {r.images[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.images[0]} alt="" className="h-16 w-16 shrink-0 rounded border border-slate-100 object-contain" />
                ) : (
                  <div className="h-16 w-16 shrink-0 rounded border border-dashed border-slate-300" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{r.title || r.asin}</p>
                  <p className="text-xs text-slate-500">{r.brand} · ASIN {r.asin}{r.price ? ` · ${inr(r.price)}` : ''}</p>
                </div>
                {have ? (
                  <Link href={`/admin/products/${have.id}`} className="shrink-0 text-xs font-bold text-slate-700 hover:underline">Already added → Edit</Link>
                ) : (
                  <Link href={`/admin/products/new?asin=${r.asin}`} className="shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800">Import</Link>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
