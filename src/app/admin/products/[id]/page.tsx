import Link from 'next/link';
import { ConfirmSubmit } from '@/components/admin/ConfirmSubmit';
import { FormGuard } from '@/components/admin/FormGuard';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getAllProductsAdmin, getCategoriesAdmin, getPriceHistoryFor, getProductById } from '@/lib/data';
import { getSettings } from '@/lib/settings';
import { amazonConfigured, buildAmazonUrl, fetchItems } from '@/lib/amazon';
import { blankProduct } from '@/lib/mappers';
import { SCORE_FACTORS, SCORE_NAME } from '@/lib/scoring';
import type { ProductRecord } from '@/lib/types';
import { faqsToText, specsToText } from '@/lib/form';
import { fmtDate, inr } from '@/lib/format';
import { ImageField } from '@/components/ImageField';
import { RichTextEditor } from '@/components/RichTextEditor';
import { deleteProductAction, saveProductAction } from '../../actions';
import {
  AdminShell, Card, Check, ERROR_TEXT, Field, Notice, PageHeader, StickyBar, btnDanger, btnPrimary, inputCls,
} from '../../_components/ui';

export const dynamic = 'force-dynamic';

const BADGES = ['', 'Best Overall', 'Best Value', 'Budget Pick', 'Premium Pick'];

export default async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; from?: string; asin?: string; exists?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === 'new';

  const sourceId = isNew ? Number(sp.from) || 0 : Number(id);
  if (!isNew && !sourceId) notFound();
  const source = sourceId ? await getProductById(sourceId) : undefined;
  if (!isNew && !source) notFound();

  const cats = await getCategoriesAdmin();
  const history = !isNew && source?.id ? await getPriceHistoryFor(source.id) : [];

  // ---- Amazon import: /admin/products/new?asin=XXXXXXXXXX
  let imported: Partial<ProductRecord> | undefined;
  let importNote = '';
  let importError = '';
  let amazonFeatures: string[] = [];
  const asinParam = isNew ? (sp.asin || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) : '';
  if (asinParam) {
    const tag = (await getSettings()).amazon_tag;
    imported = { asin: asinParam, affiliateUrl: buildAmazonUrl(asinParam, tag) };
    if (amazonConfigured()) {
      try {
        const it = (await fetchItems([asinParam], true)).get(asinParam);
        if (it && it.title) {
          imported = {
            ...imported,
            title: it.title,
            brand: it.brand,
            images: it.images,
            currentPrice: it.price ?? 0,
            mrp: it.mrp ?? it.price ?? 0,
          };
          amazonFeatures = it.features;
          importNote = 'Imported from Amazon. Check every field below, add your own review text, then save.';
        } else {
          importError = 'Amazon returned no details for this ASIN. ASIN and your affiliate link are filled in.';
        }
      } catch (e) {
        importError = `${(e as Error).message}. ASIN and your affiliate link are filled in.`;
      }
    } else {
      importNote = 'ASIN and affiliate link are filled in. Amazon API is not connected, so add title, price and images by hand (or connect the API for auto-fill).';
    }
    const dup = (await getAllProductsAdmin()).find((x) => x.asin?.toUpperCase() === asinParam);
    if (dup) importError = `A product with this ASIN already exists: ${dup.title}. Open it from the products list to edit instead.`;
  }

  const p: ProductRecord | undefined = imported ? { ...blankProduct(), ...imported } : source;
  const isCopy = isNew && Boolean(sp.from);
  const editingId = isNew ? '' : String(p?.id || '');

  return (
    <AdminShell active="products">
      <PageHeader
        title={isNew ? (isCopy && p ? `New product (copy of ${p.title})` : imported ? 'New product (from Amazon)' : 'Add product') : `Edit: ${p?.title}`}
        action={<Link href="/admin/products" className="text-xs font-semibold text-slate-600 hover:underline">← All products</Link>}
      />
      {sp.error && <Notice kind="error">{ERROR_TEXT[sp.error] || 'Something went wrong.'}</Notice>}
      {sp.exists && <Notice>This ASIN was already added, so you are editing the existing product.</Notice>}
      {importNote && <Notice>{importNote}</Notice>}
      {importError && <Notice kind="error">{importError}</Notice>}
      {amazonFeatures.length > 0 && (
        <details className="mb-5 rounded-lg border border-slate-200 bg-white p-4 text-sm">
          <summary className="cursor-pointer font-semibold text-slate-800">Amazon listing features (reference only, not saved)</summary>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">{amazonFeatures.map((f) => <li key={f}>{f}</li>)}</ul>
          <p className="mt-2 text-[11px] text-slate-500">Write your own pros, cons and verdict in your words. Do not paste Amazon&apos;s text.</p>
        </details>
      )}
      {cats.length === 0 && (
        <Notice kind="error">No categories yet. Add categories first (Dashboard → Import sample products, or Categories page).</Notice>
      )}

      <form action={saveProductAction} className="space-y-5">
        <FormGuard />
        {editingId && <input type="hidden" name="id" value={editingId} />}

        <Card title="Basics">
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <Field label="Product title *" full>
              <input name="title" required defaultValue={isCopy ? '' : p?.title || ''} placeholder="e.g. Sujata Dynamix 900W Mixer Grinder (3 Jars)" className={inputCls} />
            </Field>
            <Field label="Brand *">
              <input name="brand" required defaultValue={p?.brand || ''} className={inputCls} />
            </Field>
            <Field label="Category *">
              <select name="categorySlug" defaultValue={p?.categorySlug || cats[0]?.slug} className={inputCls}>
                {cats.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name} ({c.groupName})</option>
                ))}
              </select>
            </Field>
            <Field label="URL slug" help="Leave empty to make it from the title.">
              <input name="slug" defaultValue={isNew ? '' : p?.slug || ''} className={inputCls} />
            </Field>
            <Field label="Badge" help="Shown on cards and as the category 'Best Overall / Best Value / Budget / Premium' pick.">
              <select name="badge" defaultValue={p?.badge || ''} className={inputCls}>
                {BADGES.map((b) => (
                  <option key={b} value={b}>{b || '— none —'}</option>
                ))}
              </select>
            </Field>
            <Check name="isEditorPick" label="Our Pick for the homepage category card" defaultChecked={p?.isEditorPick} />
            <Check name="isPublished" label="Published (untick to hide from the site)" defaultChecked={p ? p.isPublished : true} />
          </div>
        </Card>

        <Card title="Prices & links">
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <Field label="Current Amazon price (₹) *" help="Changing this records a price-history entry automatically (drives “Price drops this week”).">
              <input type="number" name="currentPrice" required defaultValue={p?.currentPrice || ''} className={inputCls} />
            </Field>
            <Field label="MRP (₹)">
              <input type="number" name="mrp" defaultValue={p?.mrp || ''} className={inputCls} />
            </Field>
            <Field label="Amazon ASIN" help="Optional if you paste the full link below. With only an ASIN, the link is built with your Amazon tag.">
              <input name="asin" defaultValue={p?.asin || ''} className={inputCls} />
            </Field>
            <Field label="Amazon affiliate link">
              <input name="affiliateUrl" defaultValue={p?.affiliateUrl || ''} placeholder="https://www.amazon.in/dp/…?tag=…" className={inputCls} />
            </Field>
            <Field label="Flipkart price (₹)" help="Optional.">
              <input type="number" name="flipkartPrice" defaultValue={p?.flipkartPrice ?? ''} className={inputCls} />
            </Field>
            <Field label="Flipkart link">
              <input name="flipkartUrl" defaultValue={p?.flipkartUrl || ''} className={inputCls} />
            </Field>
            <Field label="Price a week ago (₹), optional override" help="Normally automatic from history. Fill only to force a price-drop badge.">
              <input type="number" name="previousPrice" defaultValue={p?.previousPrice || ''} className={inputCls} />
            </Field>
            <Field label="“Lowest in N days” (manual, optional)" help="Calculated automatically once the product has price history.">
              <input type="number" name="lowestInDays" defaultValue={p?.lowestInDays || ''} className={inputCls} />
            </Field>
            <Field label="Amazon rating">
              <input name="amazonRating" defaultValue={p?.amazonRating || '4.3'} className={inputCls} />
            </Field>
            <Field label="Amazon review count">
              <input type="number" name="amazonReviewCount" defaultValue={p?.amazonReviewCount || 100} className={inputCls} />
            </Field>
            <Field label="Warranty" help="e.g. 2 years">
              <input name="warranty" defaultValue={p?.warranty || ''} className={inputCls} />
            </Field>
          </div>
          {history.length > 0 && (
            <p className="mt-4 text-xs text-slate-500">
              Recent price history: {history.map((h) => `${inr(h.price)} (${fmtDate(h.at)})`).join(' · ')}
            </p>
          )}
        </Card>

        <Card title={`${SCORE_NAME} (0–100 each)`}>
          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-5">
            {SCORE_FACTORS.map((f) => (
              <div key={f.key}>
                <label className="block text-[11px] text-slate-600">{f.label} ({f.weight}%)</label>
                <input
                  type="number" min={0} max={100} name={f.key}
                  defaultValue={p ? p.score[f.key] : f.formDefault}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1"
                />
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">The total out of 100 is calculated automatically from these five scores.</p>
        </Card>

        <Card title="Review content">
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <Field label="Bottom line / verdict *" full>
              <textarea name="verdict" required rows={2} defaultValue={p?.verdict || ''} className={inputCls} />
            </Field>
            <Field label="Best for (one line)" full>
              <input name="bestFor" defaultValue={p?.bestFor || ''} placeholder="Heavy daily grinding, including idli and dosa batter" className={inputCls} />
            </Field>
            <Field label="Pros (one per line)">
              <textarea name="pros" rows={4} defaultValue={p?.pros.join('\n') || ''} className={inputCls} />
            </Field>
            <Field label="Cons (one per line)">
              <textarea name="cons" rows={4} defaultValue={p?.cons.join('\n') || ''} className={inputCls} />
            </Field>
            <Field label="A good fit for (one per line)">
              <textarea name="goodFit" rows={3} defaultValue={p?.goodFit.join('\n') || ''} className={inputCls} />
            </Field>
            <Field label="Skip it if you want (one per line)">
              <textarea name="skipIf" rows={3} defaultValue={p?.skipIf.join('\n') || ''} className={inputCls} />
            </Field>
            <Field label="Specs (Key: Value, one per line)">
              <textarea name="specs" rows={6} defaultValue={p ? specsToText(p.specs) : 'Wattage: \nCapacity: \nWarranty: '} className={`${inputCls} font-mono`} />
            </Field>
            <Field label="Care & maintenance tips (one per line)">
              <textarea name="careTips" rows={6} defaultValue={p?.careTips.join('\n') || ''} className={inputCls} />
            </Field>
            <Field label="In detail (optional)" help="Appears under “In detail” on the product page." full>
              <RichTextEditor name="details" defaultValue={p?.details || ''} minHeight={220} />
            </Field>
            <Field label="FAQs" help="Format: Q: question  then  A: answer, with a blank line between FAQs. Price and service FAQs are added automatically." full>
              <textarea name="faqs" rows={7} defaultValue={p ? faqsToText(p.faqs) : ''} className={`${inputCls} font-mono`} />
            </Field>
          </div>
        </Card>

        <Card title="Images">
          <Field label="Product images (first one is the main picture)">
            <ImageField name="images" multiple defaultValue={p?.images.join('\n') || ''} />
          </Field>
        </Card>

        <StickyBar>
          <button type="submit" className={btnPrimary}>{isNew ? 'Save product' : 'Update product'}</button>
          <Link href="/admin/products" className="text-sm font-semibold text-slate-600 hover:underline">Cancel</Link>
          {!isNew && p?.slug && (
            <Link href={`/${p.categorySlug}/${p.slug}`} target="_blank" className="ml-auto text-sm font-bold text-amber-700 hover:underline">View on site ↗</Link>
          )}
        </StickyBar>
      </form>

      {!isNew && p?.id && (
        <form action={deleteProductAction} className="mt-8 border-t border-slate-300 pt-6">
          <input type="hidden" name="id" value={p.id} />
          <ConfirmSubmit
            label="Delete this product permanently"
            title="Delete this product?"
            message={`“${p.title}” and its price history will be permanently deleted. To just remove it from the site, untick “Published” and save instead.`}
            className={btnDanger}
          />
        </form>
      )}
    </AdminShell>
  );
}
