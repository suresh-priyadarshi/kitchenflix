import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getPosts } from '@/lib/data';
import { fmtDate } from '@/lib/format';
import { AdminShell, Notice, PageHeader, btnPrimary } from '../_components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminPosts({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const list = await getPosts({ includeDrafts: true });

  return (
    <AdminShell active="posts">
      <PageHeader
        title={`Blog / Buying guides (${list.length})`}
        subtitle="Write guides and comparisons. They appear on /blog, the homepage and the related category."
        action={<Link href="/admin/posts/new" className={btnPrimary}>+ New post</Link>}
      />
      {sp.saved && <Notice>Post saved.</Notice>}
      {sp.deleted && <Notice>Post deleted.</Notice>}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {list.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-600">No posts yet.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
              <tr>
                <th className="p-3">Title</th>
                <th className="p-3">Status</th>
                <th className="p-3">Date</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {list.map((p) => (
                <tr key={p.id}>
                  <td className="p-3">
                    <p className="font-semibold text-slate-900">{p.title}</p>
                    <p className="text-[11px] text-slate-500">/blog/{p.slug}</p>
                  </td>
                  <td className="p-3 text-xs font-bold">
                    {p.isPublished ? <span className="text-emerald-700">Published</span> : <span className="text-slate-500">Draft</span>}
                    {p.featured && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-amber-800">Featured</span>}
                  </td>
                  <td className="p-3 text-slate-600">{fmtDate(p.publishedAt)}</td>
                  <td className="space-x-3 p-3 text-right text-xs font-bold">
                    <Link href={`/admin/posts/${p.id}`} className="text-slate-800 hover:underline">Edit</Link>
                    {p.isPublished && <Link href={`/blog/${p.slug}`} target="_blank" className="text-amber-700 hover:underline">View</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminShell>
  );
}
