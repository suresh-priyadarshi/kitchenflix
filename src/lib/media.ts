import { pool } from '@/db';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { ensureSchema } from './schema-sql';
import { slugify } from './format';
import { mediaUrl } from './media-url';
import type { MediaItem } from './types';

const COLS = 'id, name, title, alt_text, slug, mime, size, created_at';

function toItem(r: RowDataPacket): MediaItem {
  return {
    id: Number(r.id),
    name: String(r.name),
    title: String(r.title || ''),
    alt: String(r.alt_text || ''),
    slug: String(r.slug || ''),
    mime: String(r.mime),
    size: Number(r.size),
    url: mediaUrl(Number(r.id), String(r.slug || ''), String(r.mime)),
    createdAt: new Date(r.created_at).toISOString(),
  };
}

// If the media columns/table are missing, create them once and retry.
async function run<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (e) {
    const errno = (e as { errno?: number }).errno;
    if (errno === 1054 || errno === 1146) {
      await ensureSchema();
      return fn();
    }
    throw e;
  }
}

export async function listMedia(q = '', limit = 60, offset = 0): Promise<{ items: MediaItem[]; total: number }> {
  if (!process.env.DATABASE_URL) return { items: [], total: 0 };
  const like = `%${q.trim()}%`;
  const where = q.trim() ? 'WHERE name LIKE ? OR title LIKE ? OR alt_text LIKE ? OR slug LIKE ?' : '';
  const params = q.trim() ? [like, like, like, like] : [];
  try {
    return await run(async () => {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT ${COLS} FROM media ${where} ORDER BY id DESC LIMIT ? OFFSET ?`,
        [...params, limit, offset]
      );
      const [cnt] = await pool.query<RowDataPacket[]>(`SELECT COUNT(*) AS c FROM media ${where}`, params);
      return { items: rows.map(toItem), total: Number(cnt[0]?.c ?? 0) };
    });
  } catch {
    return { items: [], total: 0 };
  }
}

export async function getMedia(id: number): Promise<MediaItem | undefined> {
  try {
    const rows = await run(async () => (await pool.query<RowDataPacket[]>(`SELECT ${COLS} FROM media WHERE id = ? LIMIT 1`, [id]))[0]);
    return rows[0] ? toItem(rows[0]) : undefined;
  } catch {
    return undefined;
  }
}

export async function insertMedia(file: { name: string; mime: string; data: Buffer }): Promise<MediaItem> {
  const base = file.name.replace(/\.[^.]+$/, '');
  const title = base.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  const slug = slugify(base).slice(0, 150);
  const [res] = await run(() =>
    pool.query<ResultSetHeader>(
      'INSERT INTO media (name, mime, size, title, alt_text, slug, data) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [file.name.slice(0, 190), file.mime, file.data.length, title, '', slug, file.data]
    )
  );
  const item = await getMedia(Number(res.insertId));
  if (!item) throw new Error('Saved, but could not read the image back.');
  return item;
}

export async function updateMedia(id: number, v: { title: string; alt: string; slug: string }) {
  await run(() =>
    pool.query('UPDATE media SET title = ?, alt_text = ?, slug = ? WHERE id = ?', [
      v.title.slice(0, 255),
      v.alt.slice(0, 255),
      v.slug.slice(0, 190),
      id,
    ])
  );
}

export async function deleteMedia(id: number) {
  await pool.query('DELETE FROM media WHERE id = ?', [id]);
}

export async function serveMedia(id: number): Promise<Response> {
  if (!id) return new Response('Not found', { status: 404 });
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT mime, data FROM media WHERE id = ? LIMIT 1', [id]);
    const row = rows[0];
    if (!row) return new Response('Not found', { status: 404 });
    return new Response(new Uint8Array(row.data as Buffer), {
      headers: {
        'Content-Type': String(row.mime),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}

export async function countMediaMissingAlt(): Promise<number> {
  if (!process.env.DATABASE_URL) return 0;
  try {
    return await run(async () => {
      const [rows] = await pool.query<RowDataPacket[]>("SELECT COUNT(*) AS c FROM media WHERE alt_text = ''");
      return Number(rows[0]?.c ?? 0);
    });
  } catch {
    return 0;
  }
}
