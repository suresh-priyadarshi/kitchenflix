'use client';

import { useEffect, useRef, useState } from 'react';
import type { MediaItem } from '@/lib/types';
import { uploadImage } from '@/lib/upload-client';
import { ImageDetailsDialog } from './ImageDetailsDialog';

// Modal media library: search existing images, upload new ones, pick one or many.
export function MediaPicker({
  open,
  multiple = false,
  onClose,
  onPick,
}: {
  open: boolean;
  multiple?: boolean;
  onClose: () => void;
  onPick: (items: MediaItem[]) => void;
}) {
  const [q, setQ] = useState('');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<MediaItem[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [queue, setQueue] = useState<MediaItem[]>([]);
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load(query: string) {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/media?q=${encodeURIComponent(query)}`);
      if (!res.ok) throw new Error('Could not load the library');
      const data = (await res.json()) as { items: MediaItem[]; total: number };
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    setSelected([]);
    const t = setTimeout(() => load(q), q ? 250 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, q]);

  if (!open) return null;

  const isSel = (m: MediaItem) => selected.some((s) => s.id === m.id);
  const toggle = (m: MediaItem) =>
    setSelected((cur) => (isSel(m) ? cur.filter((s) => s.id !== m.id) : multiple ? [...cur, m] : [m]));

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setError('');
    try {
      const added: MediaItem[] = [];
      for (const f of files) added.push(await uploadImage(f));
      await load(q);
      setSelected((cur) => (multiple ? [...cur, ...added] : [added[added.length - 1]]));
      setQueue(added); // ask for rename / alt text for each new upload
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const last = selected[selected.length - 1];
  const dialogItem = queue[0] ?? editing;

  const applyUpdate = (m: MediaItem) => {
    setItems((cur) => cur.map((x) => (x.id === m.id ? m : x)));
    setSelected((cur) => cur.map((x) => (x.id === m.id ? m : x)));
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 p-3" onClick={onClose}>
      {dialogItem && (
        <ImageDetailsDialog
          key={dialogItem.id}
          item={dialogItem}
          confirmLabel="Save details"
          onCancel={() => {
            setQueue([]);
            setEditing(null);
          }}
          onDone={(m) => {
            applyUpdate(m);
            if (queue[0]) setQueue((qq) => qq.slice(1));
            else setEditing(null);
          }}
        />
      )}
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4">
          <h2 className="text-base font-extrabold text-slate-900">Media library</h2>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, title or alt text…"
            className="min-w-[200px] flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            autoFocus
          />
          <label className="cursor-pointer rounded-lg bg-amber-500 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400">
            {busy ? 'Uploading…' : '⬆ Upload new'}
            <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="hidden" onChange={onFiles} disabled={busy} />
          </label>
          <button type="button" onClick={onClose} className="text-sm font-semibold text-slate-500 hover:text-slate-900 cursor-pointer">✕ Close</button>
        </div>

        <div className="min-h-[260px] flex-1 overflow-y-auto p-4">
          {error && <p className="mb-3 text-xs font-semibold text-rose-600">{error}</p>}
          {loading && items.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">Loading…</p>
          ) : items.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate-500">{q ? 'No images match your search.' : 'No images yet. Upload one above.'}</p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
              {items.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggle(m)}
                  onDoubleClick={() => onPick([m])}
                  className={`relative overflow-hidden rounded-lg border-2 bg-white text-left cursor-pointer ${isSel(m) ? 'border-amber-500' : 'border-slate-200 hover:border-slate-400'}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.url} alt={m.alt || m.title} loading="lazy" className="h-28 w-full object-cover" />
                  {isSel(m) && <span className="absolute right-1 top-1 rounded-full bg-amber-500 px-1.5 text-xs font-bold text-slate-950">✓</span>}
                  <p className="truncate px-2 py-1.5 text-[11px] font-semibold text-slate-700">{m.title || m.name}</p>
                </button>
              ))}
            </div>
          )}
          {total > items.length && <p className="mt-3 text-center text-[11px] text-slate-500">Showing {items.length} of {total}. Use search to find older images.</p>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 p-4">
          <div className="min-w-0 text-xs text-slate-600">
            {last ? (
              <>
                <p className="truncate font-semibold text-slate-900">{last.title || last.name}</p>
                <p className="truncate">Alt: {last.alt || <span className="text-rose-600">missing (add it in Images → Edit for better SEO)</span>} · {Math.round(last.size / 1024)} KB</p>
              </>
            ) : (
              <p>{multiple ? 'Click images to select (several allowed). Double-click picks one at once.' : 'Click an image to select it. Double-click to use it directly.'}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!last}
            onClick={() => last && setEditing(last)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 disabled:opacity-40 cursor-pointer"
          >
            ✎ Edit name / alt
          </button>
          <button
            type="button"
            disabled={selected.length === 0}
            onClick={() => onPick(selected)}
            className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40 cursor-pointer"
          >
            Use {selected.length > 1 ? `${selected.length} images` : 'selected image'}
          </button>
          </div>
        </div>
      </div>
    </div>
  );
}
