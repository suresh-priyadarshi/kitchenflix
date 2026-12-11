import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { paginate } from '@/lib/paginate';
import { Pagination } from '../_components/Pagination';
import { ConfirmSubmit } from '@/components/admin/ConfirmSubmit';
import { FormGuard } from '@/components/admin/FormGuard';
import { getAllProductsAdmin, getCategoriesAdmin } from '@/lib/data';
import { faqsToText } from '@/lib/form';
import { ImageField } from '@/components/ImageField';
import { RichTextEditor } from '@/components/RichTextEditor';
import { SvgIconField } from '@/components/SvgIconField';
import { deleteCategoryAction, saveCategoryAction } from '../actions';
import {
  AdminShell, Card, ERROR_TEXT, Field, Notice, PageHeader, btnDanger, btnPrimary, inputCls,
} from '../_components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminCategories({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; page?: string; saved?: string; deleted?: string; error?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const [cats, prods] = await Promise.all([getCategoriesAdmin(), getAllProductsAdmin()]);
  const editing = sp.edit ? cats.find((c) => String(c.id) === sp.edit) : undefined;
  const pg = paginate(cats, sp.page, 15);
  const editingCount = editing ? prods.filter((p) => p.categorySlug === editing.slug).length : 0;

  return (
    <AdminShell active="categories">
      <PageHeader title="Categories" subtitle="Category pages, their intro text, FAQs and order on the site." />
      {sp.saved && <Notice>Category saved.</Notice>}
      {sp.deleted && <Notice>Category deleted. Its products are still saved but no longer have a category page.</Notice>}
      {sp.error && <Notice kind="error">{ERROR_TEXT[sp.error] || 'Something went wrong.'}</Notice>}

      <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Card title={`All categories (${cats.length})`}>
          {cats.length === 0 ? (
            <p className="text-sm text-slate-600">No categories yet. Add your first one using the form.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pg.items.map((c) => (
                <li key={c.id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <Link href={`/admin/categories?edit=${c.id}${pg.page > 1 ? `&page=${pg.page}` : ''}`} className="font-semibold text-slate-900 hover:text-amber-700 hover:underline">{c.name}</Link>
                    <p className="text-[11px] text-slate-500">
                      {c.groupName} · /{c.slug} · {prods.filter((p) => p.categorySlug === c.slug).length} products · order {c.sortOrder}
                    </p>
                  </div>
                  <Link href={`/admin/categories?edit=${c.id}${pg.page > 1 ? `&page=${pg.page}` : ''}`} className="text-xs font-bold text-slate-800 hover:underline">Edit</Link>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={pg.page} pages={pg.pages} total={pg.total} size={15} basePath="/admin/categories" />
        </Card>

        <div className="space-y-4">
          <Card title={editing ? `Edit: ${editing.name}` : 'Add category'}>
            <form action={saveCategoryAction} className="grid gap-4 text-sm md:grid-cols-2">
              <FormGuard />
              {editing && <input type="hidden" name="id" value={editing.id} />}
              <Field label="Name *">
                <input name="name" required defaultValue={editing?.name || ''} className={inputCls} />
              </Field>
              <Field label="URL slug" help="Empty = from name. Changing it updates all its products.">
                <input name="slug" defaultValue={editing?.slug || ''} className={inputCls} />
              </Field>
              <Field label="Group (menu section)">
                <input name="groupName" list="groups" defaultValue={editing?.groupName || 'Kitchen'} className={inputCls} />
                <datalist id="groups">
                  <option value="Cooking" />
                  <option value="Kitchen" />
                  <option value="Home" />
                </datalist>
              </Field>
              <Field label="Order (small number = first)">
                <input type="number" name="sortOrder" defaultValue={editing?.sortOrder ?? cats.length} className={inputCls} />
              </Field>
              <Field label="Fallback “from ₹” price" help="Used only while the category has no products.">
                <input type="number" name="startingPrice" defaultValue={editing?.startingPrice || 0} className={inputCls} />
              </Field>
              <Field label="Icon (emoji)" help="Shown in the menu. Leave empty to pick one automatically from the name, e.g. 🍟 🔥 🧊 💧">
                <input name="icon" maxLength={8} defaultValue={editing?.icon || ''} placeholder="🍳" className={inputCls} />
              </Field>
              <Field label="Custom SVG icon (optional, replaces the emoji)" help="Paste the full SVG code, e.g. from lucide.dev or heroicons.com (use the outline style, stroke=currentColor). It takes the site colours automatically." full>
                <SvgIconField key={editing?.id ?? 'new'} name="iconSvg" defaultValue={editing?.iconSvg || ''} />
              </Field>
              <Field label="Category image">
                <ImageField name="image" defaultValue={editing?.image || ''} />
              </Field>
              <Field label="Category page title" help="Visible page heading. Leave blank to use “Best [category] in India (current year)”." full>
                <input name="pageTitle" defaultValue={editing?.pageTitle || ''} placeholder={`Best ${editing?.name || 'category'} in India (${new Date().getFullYear()})`} className={inputCls} />
              </Field>
              <Field label="Short description under title" help="Visible directly below the category heading. Leave blank to use the default description." full>
                <textarea name="shortDescription" rows={2} maxLength={300} defaultValue={editing?.shortDescription || ''} placeholder="Every model rated 4★ or higher on Amazon and scored for Indian homes." className={inputCls} />
              </Field>
              <Field label="Intro / buying advice" help="Shown at the top of the category page. Good for SEO." full>
                <RichTextEditor key={editing?.id ?? 'new'} name="intro" defaultValue={editing?.intro || ''} minHeight={200} />
              </Field>
              <Field label="Category FAQs" help="Q: question  then  A: answer, blank line between FAQs." full>
                <textarea name="faqs" rows={6} defaultValue={editing ? faqsToText(editing.faqs) : ''} className={`${inputCls} font-mono`} />
              </Field>
              <Field label="SEO title (optional)" full>
                <input name="seoTitle" defaultValue={editing?.seoTitle || ''} className={inputCls} />
              </Field>
              <Field label="SEO description (optional)" full>
                <input name="seoDescription" defaultValue={editing?.seoDescription || ''} className={inputCls} />
              </Field>
              <div className="flex items-center gap-4 md:col-span-2">
                <button type="submit" className={btnPrimary}>{editing ? 'Update category' : 'Add category'}</button>
                {editing && <Link href="/admin/categories" className="text-xs font-semibold text-slate-600 hover:underline">Cancel</Link>}
              </div>
            </form>
            {editing && (
              <form action={deleteCategoryAction} className="mt-6 border-t border-slate-200 pt-4">
                <input type="hidden" name="id" value={editing.id} />
                <ConfirmSubmit
                  label="Delete category"
                  title="Delete this category?"
                  message={editingCount > 0
                    ? `“${editing.name}” has ${editingCount} product(s). The products are kept but their category page and menu entry will disappear until you give them another category.`
                    : `The category “${editing.name}” will be permanently deleted.`}
                  className={btnDanger}
                />
              </form>
            )}
          </Card>
        </div>
      </div>
    </AdminShell>
  );
}
