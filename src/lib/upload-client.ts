import type { MediaItem } from './types';

// Browser-side helper: shrinks the picture (max 1200px, WebP/JPEG) and uploads it to the media library.
export async function uploadImage(file: File): Promise<MediaItem> {
  let blob: Blob = file;
  let name = file.name;
  if (/^image\/(jpeg|png|webp)$/.test(file.type)) {
    try {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      canvas.getContext('2d')?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const out: Blob | null = await new Promise((res) => canvas.toBlob(res, 'image/webp', 0.85));
      if (out && out.size < file.size) {
        blob = out;
        name = name.replace(/\.[^.]+$/, '') + '.webp';
      }
    } catch {
      // fall back to the original file
    }
  }
  const fd = new FormData();
  fd.append('file', blob, name);
  const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
  const data = (await res.json().catch(() => ({}))) as Partial<MediaItem> & { error?: string };
  if (!res.ok || !data.url) throw new Error(data.error || 'Upload failed');
  return data as MediaItem;
}
