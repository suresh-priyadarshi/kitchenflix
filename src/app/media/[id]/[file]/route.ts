import { serveMedia } from '@/lib/media';

export const dynamic = 'force-dynamic';

// /media/12/any-seo-name.webp : the file name is only for SEO, the number decides the image.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; file: string }> }) {
  const { id } = await params;
  return serveMedia(Number(id));
}
