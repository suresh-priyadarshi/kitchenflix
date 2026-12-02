import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { listMedia } from '@/lib/media';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const url = new URL(req.url);
  const q = (url.searchParams.get('q') || '').slice(0, 100);
  const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
  const res = await listMedia(q, 60, (page - 1) * 60);
  return NextResponse.json(res);
}
