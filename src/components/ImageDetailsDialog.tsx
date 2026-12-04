'use client';

import { useState } from 'react';
import type { MediaItem } from '@/lib/types';

const toSlug = (s: string) =>
  s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

// Popup shown right after an upload (or from the library): rename the file, set title and alt text.
export function ImageDetailsDialog({
  item,
  confirmLabel = 'Save & use image',
  allowSkip = true,
  onDone,
  onCancel,
}: {
  item: MediaItem;
  confirmLabel?: string;
  allowSkip?: boolean;
  onDone: (item: MediaItem) => void;
  onCancel?: () => void;
}) {
  const [title, setTitle] = useState(item.title);
  const [alt, setAlt] = useState(item.alt || item.title);
  const [slug, setSlug] = useState(item.slug);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const ext = item.url.match(/\.(\w+)$/)?.[1] || '';

  async function save() {
    setBusy(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/media/${item.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, alt, slug: toSlug(slug) }),
      });
      const data = (await res.json().catch(() => ({}))) as MediaItem & { error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || 'Could not save');
      onDone(data);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const field = 'mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900';
  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      save();
    }
  };

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-900/60 p-3">
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <h2 className="text-base font-extrabold text-slate-900">Image details (for SEO)</h2>
        <div className="mt-3 flex gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.url} alt="" className="h-24 w-24 shrink-0 rounded-lg border border-slate-200 object-cover" />
          <p className="text-xs text-slate-500">
            Original file: <b className="text-slate-700">{item.name}</b>
            <br />
            {Math.round(item.size / 1024)} KB. Give it a clear name and describe the picture. Google Images and screen readers use this.
          </p>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <label className="block text-xs font-semibold text-slate-700">
            File name
            <div className="flex items-center gap-2">
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                onBlur={() => setSlug(toSlug(slug))}
                onKeyDown={onEnter}
                className={field}
                placeholder="philips-air-fryer-hd9200"
              />
              <span className="mt-1 text-xs font-semibold text-slate-500">.{ext}</span>
            </div>
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={onEnter} className={field} />
          </label>
          <label className="block text-xs font-semibold text-slate-700">
            Alt text
            <input
              value={alt}
              onChange={(e) => setAlt(e.target.value)}
              onKeyDown={onEnter}
              autoFocus
              className={field}
              placeholder="Describe what the picture shows"
            />
            <span className="mt-1 block text-[11px] font-normal text-slate-500">e.g. “Philips air fryer with the basket pulled out”</span>
          </label>
        </div>

        {error && <p className="mt-3 text-xs font-semibold text-rose-600">{error}</p>}

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          {onCancel && (
            <button type="button" onClick={onCancel} className="text-sm font-semibold text-slate-500 hover:text-slate-900 cursor-pointer">Cancel</button>
          )}
          {allowSkip && (
            <button type="button" onClick={() => onDone(item)} disabled={busy} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 cursor-pointer">
              Skip
            </button>
          )}
          <button type="button" onClick={save} disabled={busy} className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-bold text-white disabled:opacity-50 cursor-pointer">
            {busy ? 'Saving…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
