import Link from 'next/link';
import { ConfirmSubmit } from '@/components/admin/ConfirmSubmit';
import { FormGuard } from '@/components/admin/FormGuard';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getPageById } from '@/lib/data';
import { RichTextEditor } from '@/components/RichTextEditor';
import { deletePageAction, savePageAction } from '../../actions';
import {
  AdminShell, Card, Check, ERROR_TEXT, Field, Notice, PageHeader, StickyBar, btnDanger, btnPrimary, inputCls,
} from '../../_components/ui';

export const dynamic = 'force-dynamic';

export default async function EditPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  await requireAdmin();
  const { id } = await params;
  const sp = await searchParams;
  const isNew = id === 'new';
  const page = isNew ? undefined : await getPageById(Number(id));
  if (!isNew && !page) notFound();

  return (
    <AdminShell active="pages">
      <PageHeader
        title={isNew ? 'New page' : `Edit: ${page?.title}`}
        action={<Link href="/admin/pages" className="text-xs font-semibold text-slate-600 hover:underline">← All pages</Link>}
      />
      {sp.error && <Notice kind="error">{ERROR_TEXT[sp.error] || 'Something went wrong.'}</Notice>}
      <form action={savePageAction} className="space-y-5">
        <FormGuard />
        {page && <input type="hidden" name="id" value={page.id} />}
        <Card>
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <Field label="Page title *" full>
              <input name="title" required defaultValue={page?.title || ''} className={inputCls} />
            </Field>
            <Field label="URL slug" help="e.g. about → yoursite.com/about">
              <input name="slug" defaultValue={page?.slug || ''} className={inputCls} />
            </Field>
            <Field label="Footer order (small = first)">
              <input type="number" name="sortOrder" defaultValue={page?.sortOrder ?? 10} className={inputCls} />
            </Field>
            <Check name="inFooter" label="Show link in the footer" defaultChecked={page ? page.inFooter : true} />
            <Field label="SEO description" full>
              <input name="seoDescription" defaultValue={page?.seoDescription || ''} className={inputCls} />
            </Field>
          </div>
        </Card>
        <Card title="Content">
          <RichTextEditor name="content" defaultValue={page?.content || ''} minHeight={420} />
        </Card>
        <StickyBar>
          <button type="submit" className={btnPrimary}>{isNew ? 'Save page' : 'Update page'}</button>
          <Link href="/admin/pages" className="text-sm font-semibold text-slate-600 hover:underline">Cancel</Link>
          {page && (
            <Link href={`/${page.slug}`} target="_blank" className="ml-auto text-sm font-bold text-amber-700 hover:underline">View on site ↗</Link>
          )}
        </StickyBar>
      </form>
      {page && (
        <form action={deletePageAction} className="mt-8 border-t border-slate-300 pt-6">
          <input type="hidden" name="id" value={page.id} />
          <ConfirmSubmit
            label="Delete this page"
            title="Delete this page?"
            message={`The page “${page.title}” (/${page.slug}) will be permanently deleted. Links to it will stop working.`}
            className={btnDanger}
          />
        </form>
      )}
    </AdminShell>
  );
}
