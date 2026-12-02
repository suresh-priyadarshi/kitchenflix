import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getPages } from '@/lib/data';
import { AdminShell, Notice, PageHeader, btnPrimary } from '../_components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminPages({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const list = await getPages();

  return (
    <AdminShell active="pages">
      <PageHeader
        title="Pages"
        subtitle="About, Methodology, Contact, Privacy… any page here appears at yoursite.com/page-slug."
        action={<Link href="/admin/pages/new" className={btnPrimary}>+ New page</Link>}
      />
      {sp.saved && <Notice>Page saved.</Notice>}
      {sp.deleted && <Notice>Page deleted.</Notice>}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {list.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-600">
            No pages yet. Go to the Dashboard and press “Update database” to create the starter pages.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {list.map((p) => (
              <li key={p.id} className="flex items-center justify-between p-4 text-sm">
                <div>
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <p className="text-[11px] text-slate-500">/{p.slug}{p.inFooter ? ' · in footer' : ''}</p>
                </div>
                <div className="space-x-3 text-xs font-bold">
                  <Link href={`/admin/pages/${p.id}`} className="text-slate-800 hover:underline">Edit</Link>
                  <Link href={`/${p.slug}`} target="_blank" className="text-amber-700 hover:underline">View</Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AdminShell>
  );
}
