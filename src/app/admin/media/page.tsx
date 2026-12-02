import { requireAdmin } from '@/lib/auth';
import { getMediaList } from '@/lib/data';
import { MediaUploader } from '@/components/MediaUploader';
import { deleteMediaAction } from '../actions';
import { AdminShell, Card, Notice, PageHeader, btnDanger } from '../_components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminMedia({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const list = await getMediaList();

  return (
    <AdminShell active="media">
      <PageHeader
        title={`Images (${list.length})`}
        subtitle="Upload pictures here, then copy the link into products, posts or pages. You can also upload straight from any image field."
        action={<MediaUploader />}
      />
      {sp.deleted && <Notice>Image deleted.</Notice>}
      <Card>
        {list.length === 0 ? (
          <p className="text-sm text-slate-600">No images uploaded yet.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {list.map((m) => (
              <div key={m.id} className="rounded-lg border border-slate-200 p-2 text-[11px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/${m.id}`} alt={m.name} className="h-28 w-full rounded object-cover" />
                <p className="mt-2 truncate font-semibold text-slate-800">{m.name}</p>
                <input readOnly value={`/media/${m.id}`} className="mt-1 w-full rounded border border-slate-200 bg-slate-50 px-1.5 py-1 font-mono" />
                <p className="mt-1 text-slate-500">{Math.round(m.size / 1024)} KB</p>
                <form action={deleteMediaAction} className="mt-1">
                  <input type="hidden" name="id" value={m.id} />
                  <button className={`${btnDanger} !px-2 !py-1`}>Delete</button>
                </form>
              </div>
            ))}
          </div>
        )}
        <p className="mt-4 text-xs text-slate-500">Images are resized in your browser (max 1200 px) before upload and stored in your database.</p>
      </Card>
    </AdminShell>
  );
}
