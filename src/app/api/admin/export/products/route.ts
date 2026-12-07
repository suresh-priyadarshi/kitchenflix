import { isAdmin } from '@/lib/auth';
import { getAllProductsAdmin } from '@/lib/data';

export const dynamic = 'force-dynamic';

const cell = (v: unknown) => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

// Backup: all products as a spreadsheet file (opens in Excel / Google Sheets).
export async function GET() {
  if (!(await isAdmin())) return new Response('Unauthorized', { status: 401 });
  const list = await getAllProductsAdmin();
  const head = ['id', 'title', 'brand', 'category', 'asin', 'price', 'mrp', 'flipkart_price', 'score', 'amazon_rating', 'published', 'slug', 'affiliate_url'];
  const rows = list.map((p) => [p.id, p.title, p.brand, p.categoryName, p.asin, p.currentPrice, p.mrp, p.flipkartPrice, p.score.totalScore, p.amazonRating, p.isPublished ? 'yes' : 'no', p.slug, p.affiliateUrl]);
  const csv = '\ufeff' + [head, ...rows].map((r) => r.map(cell).join(',')).join('\n');
  const day = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="kitchenflix-products-${day}.csv"`,
    },
  });
}
