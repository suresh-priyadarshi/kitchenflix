import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getCategoriesAdmin, getPostById } from '@/lib/data';
import { toDatetimeLocal } from '@/lib/format';
import { ImageField } from '@/components/ImageField';
import { deletePostAction, savePostAction } from '../../actions';
import {
  AdminShell, Card, Check, ERROR_TEXT, Field, Notice, PageHeader, btnDanger, btnPrimary, inputCls,
} from '../../_components/ui';

export const dynamic = 'force-dynamic';

export default async function EditPost({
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
  const post = isNew ? undefined : await getPostById(Number(id));
  if (!isNew && !post) notFound();
  const cats = await getCategoriesAdmin();

  return (
    <AdminShell active="posts">
      <PageHeader
        title={isNew ? 'New post' : `Edit: ${post?.title}`}
        action={<Link href="/admin/posts" className="text-xs font-semibold text-slate-600 hover:underline">← All posts</Link>}
      />
      {sp.error && <Notice kind="error">{ERROR_TEXT[sp.error] || 'Something went wrong.'}</Notice>}

      <form action={savePostAction} className="space-y-5">
        {post && <input type="hidden" name="id" value={post.id} />}
        <Card>
          <div className="grid gap-4 text-sm md:grid-cols-2">
            <Field label="Title *" full>
              <input name="title" required defaultValue={post?.title || ''} className={inputCls} />
            </Field>
            <Field label="URL slug" help="Empty = from title. Final link: /blog/your-slug">
              <input name="slug" defaultValue={post?.slug || ''} className={inputCls} />
            </Field>
            <Field label="Related category (optional)" help="Shows the post on that category page.">
              <select name="categorySlug" defaultValue={post?.categorySlug || ''} className={inputCls}>
                <option value="">— none —</option>
                {cats.map((c) => (
                  <option key={c.slug} value={c.slug}>{c.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Short summary" full>
              <textarea name="excerpt" rows={2} defaultValue={post?.excerpt || ''} className={inputCls} />
            </Field>
            <Field label="Cover image">
              <ImageField name="coverImage" defaultValue={post?.coverImage || ''} />
            </Field>
            <Field label="Publish date">
              <input type="datetime-local" name="publishedAt" defaultValue={toDatetimeLocal(post?.publishedAt)} className={inputCls} />
            </Field>
            <Check name="isPublished" label="Published (untick to keep as draft)" defaultChecked={post ? post.isPublished : true} />
            <Check name="featured" label="Show on homepage “Before you buy”" defaultChecked={post?.featured} />
          </div>
        </Card>

        <Card title="Content (Markdown)">
          <textarea name="content" rows={24} defaultValue={post?.content || ''} className={`${inputCls} font-mono`} />
          <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <p className="font-bold text-slate-800">Quick help</p>
            <p><code>## Heading</code> · <code>**bold**</code> · <code>- list item</code> · <code>[link text](/product/slug)</code> · <code>![alt](/media/12)</code></p>
            <p className="mt-1">Table: <code>| Name | Price |</code> then <code>| --- | --- |</code> then rows.</p>
            <p className="mt-1">Product card on its own line: <code>[[product:philips-na120-00-air-fryer]]</code> (uses the product’s live price and Buy button).</p>
          </div>
        </Card>

        <Card title="SEO (optional)">
          <div className="grid gap-4 text-sm">
            <Field label="SEO title">
              <input name="seoTitle" defaultValue={post?.seoTitle || ''} className={inputCls} />
            </Field>
            <Field label="SEO description">
              <input name="seoDescription" defaultValue={post?.seoDescription || ''} className={inputCls} />
            </Field>
          </div>
        </Card>

        <button type="submit" className={btnPrimary}>{isNew ? 'Save post' : 'Update post'}</button>
      </form>

      {post && (
        <form action={deletePostAction} className="mt-8 border-t border-slate-300 pt-6">
          <input type="hidden" name="id" value={post.id} />
          <button type="submit" className={btnDanger}>Delete this post permanently</button>
        </form>
      )}
    </AdminShell>
  );
}
