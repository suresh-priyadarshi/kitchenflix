import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/auth';
import { getMedia, updateMedia } from '@/lib/media';
import { slugify } from '@/lib/format';

export const dynamic = 'force-dynamic';

// PATCH /api/admin/media/12  { title, alt, slug }  → rename / SEO text for one image
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const id = Number((await params).id);
  if (!id) return NextResponse.json({ error: 'Bad id' }, { status: 400 });

  const body = (await req.json().catch(() => ({}))) as { title?: string; alt?: string; slug?: string };
  const current = await getMedia(id);
  if (!current) return NextResponse.json({ error: 'Image not found' }, { status: 404 });

  const title = (body.title ?? current.title).trim();
  const alt = (body.alt ?? current.alt).trim();
  const slug = slugify(body.slug ?? current.slug).slice(0, 150) || slugify(title).slice(0, 150) || current.slug;

  await updateMedia(id, { title, alt, slug });
  const updated = await getMedia(id);
  return NextResponse.json(updated);
}
