import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getAllCategories, getPosts } from '@/lib/data';
import { fmtDate } from '@/lib/format';
import { paginate } from '@/lib/paginate';
import { deletePostAction, togglePostAction } from '../actions';
import { AdminShell, Notice, PageHeader, btnPrimary, inputCls } from '../_components/ui';
import { Pagination } from '../_components/Pagination';
import { ConfirmSubmit } from '@/components/admin/ConfirmSubmit';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 15;

export default async function AdminPosts({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string; saved?: string; deleted?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const [all, cats] = await Promise.all([getPosts({ includeDrafts: true }), getAllCategories()]);
  const catName = (slug: string) => cats.find((c) => c.slug === slug)?.name;

  const q = (sp.q || '').toLowerCase().trim();
  const list = all.filter(
    (p) =>
      (!q || p.title.toLowerCase().includes(q)) &&
      (!sp.status || (sp.status === 'published' ? p.isPublished : !p.isPublished))
  );
  const pg = paginate(list, sp.page, PAGE_SIZE);
  const drafts = all.filter((p) => !p.isPublished).length;

  return (
    <AdminShell active="posts">
      <PageHeader
        title={`Blog / Buying guides (${all.length})`}
        subtitle="Click a title to edit. Posts appear on /blog, the homepage and the related category."
        action={<Link href="/admin/posts/new" className={btnPrimary}>+ New post</Link>}
      />
      {sp.saved && <Notice>Done. Post updated.</Notice>}
      {sp.deleted && <Notice>Post deleted.</Notice>}

      <form className="mb-4 flex flex-wrap gap-2" method="get">
        <input name="q" defaultValue={sp.q || ''} placeholder="Search post title…" className={`${inputCls} !mt-0 max-w-xs`} />
        <select name="status" defaultValue={sp.status || ''} className={`${inputCls} !mt-0 max-w-[170px]`}>
          <option value="">All posts</option>
          <option value="published">Published</option>
          <option value="draft">Drafts{drafts ? ` (${drafts})` : ''}</option>
        </select>
        <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white cursor-pointer">Apply</button>
        {(sp.q || sp.status) && <Link href="/admin/posts" className="self-center text-xs font-semibold text-slate-600 hover:underline">Reset</Link>}
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {pg.items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-600">{all.length === 0 ? 'No posts yet. Write your first guide.' : 'No posts match these filters.'}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="p-3">Title</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Date</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pg.items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60">
                    <td className="p-3">
                      <Link href={`/admin/posts/${p.id}`} className="block max-w-[380px] truncate font-semibold text-slate-900 hover:text-amber-700 hover:underline" title={p.title}>
                        {p.title}
                      </Link>
                      <p className="text-[11px] text-slate-500">/blog/{p.slug}</p>
                    </td>
                    <td className="p-3 text-slate-600">{catName(p.categorySlug) || '—'}</td>
                    <td className="p-3 text-xs font-bold">
                      {p.isPublished ? <span className="rounded bg-emerald-100 px-2 py-0.5 text-emerald-800">Published</span> : <span className="rounded bg-slate-200 px-2 py-0.5 text-slate-600">Draft</span>}
                      {p.featured && <span className="ml-1.5 rounded bg-amber-100 px-2 py-0.5 text-amber-800">Featured</span>}
                    </td>
                    <td className="whitespace-nowrap p-3 text-slate-600">{fmtDate(p.publishedAt)}</td>
                    <td className="whitespace-nowrap p-3 text-right">
                      <div className="flex items-center justify-end gap-3 text-xs font-bold">
                        <Link href={`/admin/posts/${p.id}`} className="text-slate-800 hover:underline">Edit</Link>
                        <form action={togglePostAction}>
                          <input type="hidden" name="id" value={p.id} />
                          <button className="text-slate-500 hover:underline cursor-pointer">{p.isPublished ? 'Unpublish' : 'Publish'}</button>
                        </form>
                        {p.isPublished && <Link href={`/blog/${p.slug}`} target="_blank" className="text-amber-700 hover:underline">View ↗</Link>}
                        <form action={deletePostAction}>
                          <input type="hidden" name="id" value={p.id} />
                          <ConfirmSubmit
                            label="Delete"
                            title="Delete this post?"
                            message={`“${p.title}” will be permanently deleted. If you only want to hide it, use Unpublish instead.`}
                            className="text-rose-600 hover:underline cursor-pointer"
                          />
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Pagination page={pg.page} pages={pg.pages} total={pg.total} size={PAGE_SIZE} basePath="/admin/posts" params={{ q: sp.q, status: sp.status }} />
    </AdminShell>
  );
}
