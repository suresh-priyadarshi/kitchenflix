import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { revalidatePath } from 'next/cache';
import { refreshBatch } from '@/lib/price-refresh';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET || '';
  if (secret.length < 16) return false; // refuse to run with a weak / missing secret
  const url = new URL(req.url);
  const given = url.searchParams.get('key') || req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const result = await refreshBatch(50);
  revalidatePath('/', 'layout');
  return NextResponse.json(result);
}
