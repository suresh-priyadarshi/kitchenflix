import Link from 'next/link';
import { ConfirmSubmit } from '@/components/admin/ConfirmSubmit';
import { FormGuard } from '@/components/admin/FormGuard';
import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { getAllProductsAdmin, getCategoriesAdmin, getPostById } from '@/lib/data';
import { toDatetimeLocal } from '@/lib/format';
import { ImageField } from '@/components/ImageField';
import { RichTextEditor } from '@/components/RichTextEditor';
import { deletePostAction, savePostAction } from '../../actions';
import {
  AdminShell, Card, Check, ERROR_TEXT, Field, Notice, PageHeader, StickyBar, btnDanger, btnPrimary, inputCls,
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
  const [cats, prods] = await Promise.all([getCategoriesAdmin(), getAllProductsAdmin()]);

  return (
    <AdminShell active="posts">
      <PageHeader
        title={isNew ? 'New post' : `Edit: ${post?.title}`}
        action={<Link href="/admin/posts" className="text-xs font-semibold text-slate-600 hover:underline">← All posts</Link>}
      />
      {sp.error && <Notice kind="error">{ERROR_TEXT[sp.error] || 'Something went wrong.'}</Notice>}

      <form action={savePostAction} className="space-y-5">
        <FormGuard />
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

        <Card title="Content">
          <RichTextEditor
            name="content"
            defaultValue={post?.content || ''}
            products={prods.filter((x) => x.isPublished).map((x) => ({ slug: x.slug, title: x.title }))}
            minHeight={460}
          />
          <p className="mt-2 text-xs text-slate-500">
            Use the toolbar like a normal word processor. <b>+ Product card…</b> inserts a live product box (price + Buy button) that stays up to date.
          </p>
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

        <StickyBar>
          <button type="submit" className={btnPrimary}>{isNew ? 'Save post' : 'Update post'}</button>
          <Link href="/admin/posts" className="text-sm font-semibold text-slate-600 hover:underline">Cancel</Link>
          {post && post.isPublished && (
            <Link href={`/blog/${post.slug}`} target="_blank" className="ml-auto text-sm font-bold text-amber-700 hover:underline">View on site ↗</Link>
          )}
        </StickyBar>
      </form>

      {post && (
        <form action={deletePostAction} className="mt-8 border-t border-slate-300 pt-6">
          <input type="hidden" name="id" value={post.id} />
          <ConfirmSubmit
            label="Delete this post permanently"
            title="Delete this post?"
            message={`“${post.title}” will be permanently deleted. To keep it but hide it, untick “Published” and save instead.`}
            className={btnDanger}
          />
        </form>
      )}
    </AdminShell>
  );
}
