import { NextResponse } from 'next/server';
import type { ResultSetHeader } from 'mysql2/promise';
import { pool } from '@/db';
import { isAdmin } from '@/lib/auth';
import { ensureSchema } from '@/lib/schema-sql';

export const dynamic = 'force-dynamic';

const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_BYTES = 3 * 1024 * 1024;

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No file' }, { status: 400 });
  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json({ error: 'Only JPG, PNG, WebP or GIF images are allowed.' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Image is larger than 3 MB.' }, { status: 400 });
  }

  const data = Buffer.from(await file.arrayBuffer());
  const name = (file.name || 'image').slice(0, 190);
  const run = () =>
    pool.query<ResultSetHeader>('INSERT INTO media (name, mime, size, data) VALUES (?, ?, ?, ?)', [
      name,
      file.type,
      data.length,
      data,
    ]);

  try {
    let result;
    try {
      [result] = await run();
    } catch {
      await ensureSchema(); // media table may not exist yet
      [result] = await run();
    }
    return NextResponse.json({ url: `/media/${result.insertId}` });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 500 });
  }
}
