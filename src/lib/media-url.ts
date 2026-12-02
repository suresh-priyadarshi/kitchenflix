const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };

// SEO-friendly URL: /media/12/philips-air-fryer.webp  (the plain /media/12 keeps working too)
export function mediaUrl(id: number, slug: string, mime: string): string {
  return slug ? `/media/${id}/${slug}.${EXT[mime] || 'img'}` : `/media/${id}`;
}
