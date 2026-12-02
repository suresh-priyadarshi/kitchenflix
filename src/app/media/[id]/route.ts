import { pool } from '@/db';
import type { RowDataPacket } from 'mysql2/promise';

export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const num = Number(id);
  if (!num) return new Response('Not found', { status: 404 });
  try {
    const [rows] = await pool.query<RowDataPacket[]>('SELECT mime, data FROM media WHERE id = ? LIMIT 1', [num]);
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
