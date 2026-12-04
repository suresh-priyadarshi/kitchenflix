'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { uploadImage } from '@/lib/upload-client';

export function MediaUploader() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setError('');
    try {
      let lastId = 0;
      for (const f of files) lastId = (await uploadImage(f)).id;
      router.push(`/admin/media?edit=${lastId}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <label className="cursor-pointer rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-400">
        {busy ? 'Uploading…' : '⬆ Upload images'}
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple onChange={onFiles} className="hidden" disabled={busy} />
      </label>
      {error && <span className="text-xs font-medium text-rose-600">{error}</span>}
    </div>
  );
}
