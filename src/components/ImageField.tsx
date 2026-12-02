'use client';

import { useState } from 'react';
import { uploadImage } from '@/lib/upload-client';
import { MediaPicker } from './MediaPicker';
import type { MediaItem } from '@/lib/types';

export function ImageField({
  name,
  defaultValue = '',
  multiple = false,
  placeholder,
}: {
  name: string;
  defaultValue?: string;
  multiple?: boolean;
  placeholder?: string;
}) {
  const [value, setValue] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);

  const urls = value.split('\n').map((s) => s.trim()).filter(Boolean);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setError('');
    try {
      const added: string[] = [];
      for (const f of files) added.push((await uploadImage(f)).url);
      setValue((prev) => (multiple ? [...prev.split('\n').filter((s) => s.trim()), ...added].join('\n') : added[0]));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function onPick(items: MediaItem[]) {
    const urls = items.map((m) => m.url);
    setValue((prev) => (multiple ? [...prev.split('\n').filter((x) => x.trim()), ...urls].join('\n') : urls[0]));
    setPickerOpen(false);
  }

  return (
    <div className="mt-1 space-y-2">
      <MediaPicker open={pickerOpen} multiple={multiple} onClose={() => setPickerOpen(false)} onPick={onPick} />
      <textarea
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={multiple ? 3 : 1}
        placeholder={placeholder || (multiple ? 'One image URL per line (first = main image)' : 'Image URL')}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
      />
      <div className="flex flex-wrap items-center gap-3">
        <label className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50">
          {busy ? 'Uploading…' : '⬆ Upload from device'}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple={multiple} onChange={onFiles} className="hidden" disabled={busy} />
        </label>
        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
        >
          📚 Choose from library
        </button>
        {error && <span className="text-xs font-medium text-rose-600">{error}</span>}
      </div>
      {urls.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {urls.slice(0, 8).map((u, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={u + i} src={u} alt="" className="h-16 w-16 rounded-md border border-slate-200 object-cover" />
          ))}
        </div>
      )}
    </div>
  );
}
