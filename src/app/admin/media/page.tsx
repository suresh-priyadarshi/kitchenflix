import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { getMedia, listMedia } from '@/lib/media';
import { MediaUploader } from '@/components/MediaUploader';
import { ConfirmSubmit } from '@/components/admin/ConfirmSubmit';
import { Pagination } from '../_components/Pagination';
import { deleteMediaAction, updateMediaAction } from '../actions';
import { AdminShell, Card, Field, Notice, PageHeader, btnDanger, btnPrimary, inputCls } from '../_components/ui';

export const dynamic = 'force-dynamic';

export default async function AdminMedia({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; edit?: string; page?: string; saved?: string; deleted?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q || '').trim();
  const PAGE_SIZE = 24;
  const page = Math.max(1, Number(sp.page) || 1);
  const [{ items, total }, editing] = await Promise.all([
    listMedia(q, PAGE_SIZE, (page - 1) * PAGE_SIZE),
    sp.edit ? getMedia(Number(sp.edit)) : Promise.resolve(undefined),
  ]);
  const ext = editing?.url.match(/\.(\w+)$/)?.[1] || '';

  return (
    <AdminShell active="media">
      <PageHeader
        title={`Media library (${total})`}
        subtitle="All uploaded images. Edit the file name, title and alt text for SEO. These are used when you insert an image from the library."
        action={<MediaUploader />}
      />
      {sp.deleted && <Notice>Image deleted.</Notice>}
      {sp.saved && <Notice>Image details saved.</Notice>}

      {editing && (
        <div className="mb-6">
          <Card title={`Edit image #${editing.id}`}>
            <div className="grid gap-6 md:grid-cols-[260px_1fr]">
              <div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={editing.url} alt={editing.alt} className="w-full rounded-lg border border-slate-200 object-contain" />
                <p className="mt-2 text-[11px] text-slate-500">
                  {Math.round(editing.size / 1024)} KB · original: {editing.name}
                </p>
              </div>
              <div>
                <form action={updateMediaAction} className="grid gap-4 text-sm">
                  <input type="hidden" name="id" value={editing.id} />
                  <Field label="Title" help="Shown as tooltip and used as a fallback alt text.">
                    <input name="title" defaultValue={editing.title} className={inputCls} />
                  </Field>
                  <Field label="Alt text (important for SEO and accessibility)" help="Describe what the picture shows, e.g. “Philips air fryer with basket pulled out”.">
                    <input name="alt" defaultValue={editing.alt} className={inputCls} />
                  </Field>
                  <Field label="File name (SEO)" help="Lowercase words with hyphens. Old links keep working after you rename.">
                    <div className="mt-1 flex items-center gap-2">
                      <input name="slug" defaultValue={editing.slug} className={`${inputCls} !mt-0`} />
                      <span className="text-xs font-semibold text-slate-500">.{ext}</span>
                    </div>
                  </Field>
                  <div className="text-xs text-slate-500">
                    Link: <code className="rounded bg-slate-100 px-1.5 py-0.5">{editing.url}</code>
                  </div>
                  <div className="flex items-center gap-4">
                    <button type="submit" className={btnPrimary}>Save image details</button>
                    <Link href="/admin/media" className="text-xs font-semibold text-slate-600 hover:underline">Close</Link>
                  </div>
                </form>
                <form action={deleteMediaAction} className="mt-5 border-t border-slate-200 pt-4">
                  <input type="hidden" name="id" value={editing.id} />
                  <ConfirmSubmit
                    label="Delete image"
                    title="Delete this image?"
                    message={`“${editing.title || editing.name}” will be permanently deleted. Posts or products that still use it will show a broken image.`}
                    className={btnDanger}
                  />
                  <span className="ml-3 text-[11px] text-slate-500">Pages that still use it will show a broken image.</span>
                </form>
              </div>
            </div>
          </Card>
        </div>
      )}

      <form method="get" className="mb-4 flex gap-2">
        <input name="q" defaultValue={q} placeholder="Search images by name, title or alt text…" className={`${inputCls} !mt-0 max-w-md`} />
        <button className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white cursor-pointer">Search</button>
        {q && <Link href="/admin/media" className="self-center text-xs font-semibold text-slate-600 hover:underline">Clear</Link>}
      </form>

      <Card>
        {items.length === 0 ? (
          <p className="text-sm text-slate-600">{q ? 'No images match your search.' : 'No images uploaded yet.'}</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {items.map((m) => (
              <Link
                key={m.id}
                href={`/admin/media?edit=${m.id}${q ? `&q=${encodeURIComponent(q)}` : ''}${page > 1 ? `&page=${page}` : ''}`}
                className={`rounded-lg border p-2 text-[11px] hover:border-slate-400 ${editing?.id === m.id ? 'border-amber-500' : 'border-slate-200'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={m.url} alt={m.alt || m.title} loading="lazy" className="h-28 w-full rounded object-cover" />
                <p className="mt-2 truncate font-semibold text-slate-800">{m.title || m.name}</p>
                <p className={`mt-0.5 truncate ${m.alt ? 'text-emerald-700' : 'text-rose-600'}`}>{m.alt ? `Alt: ${m.alt}` : 'Alt text missing'}</p>
              </Link>
            ))}
          </div>
        )}
        <Pagination page={page} pages={Math.max(1, Math.ceil(total / PAGE_SIZE))} total={total} size={PAGE_SIZE} basePath="/admin/media" params={{ q: q || undefined }} />
        <p className="mt-4 text-xs text-slate-500">Images are resized in your browser (max 1200 px) before upload and stored in your database. Click an image to edit.</p>
      </Card>
    </AdminShell>
  );
}
