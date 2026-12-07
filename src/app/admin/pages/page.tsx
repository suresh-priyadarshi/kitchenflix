import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getPages } from '@/lib/data';
import { paginate } from '@/lib/paginate';
import { deletePageAction } from '../actions';
import { AdminShell, Notice, PageHeader, btnPrimary } from '../_components/ui';
import { Pagination } from '../_components/Pagination';
import { ConfirmSubmit } from '@/components/admin/ConfirmSubmit';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 20;

export default async function AdminPages({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; saved?: string; deleted?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const all = await getPages();
  const pg = paginate(all, sp.page, PAGE_SIZE);

  return (
    <AdminShell active="pages">
      <PageHeader
        title={`Pages (${all.length})`}
        subtitle="Click a title to edit. About, Methodology, Contact, Privacy… any page appears at yoursite.com/page-slug."
        action={<Link href="/admin/pages/new" className={btnPrimary}>+ New page</Link>}
      />
      {sp.saved && <Notice>Page saved.</Notice>}
      {sp.deleted && <Notice>Page deleted.</Notice>}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {pg.items.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-600">
            No pages yet. Go to the Dashboard and press “Update database” to create the starter pages.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {pg.items.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm hover:bg-slate-50/60">
                <div className="min-w-0">
                  <Link href={`/admin/pages/${p.id}`} className="block truncate font-semibold text-slate-900 hover:text-amber-700 hover:underline">{p.title}</Link>
                  <p className="text-[11px] text-slate-500">/{p.slug}{p.inFooter ? ' · shown in footer' : ''}</p>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold">
                  <Link href={`/admin/pages/${p.id}`} className="text-slate-800 hover:underline">Edit</Link>
                  <Link href={`/${p.slug}`} target="_blank" className="text-amber-700 hover:underline">View ↗</Link>
                  <form action={deletePageAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <ConfirmSubmit
                      label="Delete"
                      title="Delete this page?"
                      message={`The page “${p.title}” (/${p.slug}) will be permanently deleted. Links to it will stop working.`}
                      className="text-rose-600 hover:underline cursor-pointer"
                    />
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Pagination page={pg.page} pages={pg.pages} total={pg.total} size={PAGE_SIZE} basePath="/admin/pages" />
    </AdminShell>
  );
}
