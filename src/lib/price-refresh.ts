import { asc, eq } from 'drizzle-orm';
import { db } from '@/db';
import { priceHistory, products } from '@/db/schema';
import { amazonConfigured, fetchItems } from './amazon';

export interface RefreshResult {
  checked: number;
  changed: number;
  error: string;
}

// Refreshes the products that were checked longest ago (max `limit` per run, 10 ASINs per API call,
// 1 call per second). Run it repeatedly (admin button or scheduled cron) and it cycles through everything.
export async function refreshBatch(limit = 50): Promise<RefreshResult> {
  if (!amazonConfigured()) return { checked: 0, changed: 0, error: 'Amazon API not connected' };

  const rows = await db.select().from(products).orderBy(asc(products.updatedAt)).limit(400);
  const batch = rows.filter((r) => r.asin).slice(0, limit);
  let changed = 0;
  let checked = 0;
  let error = '';

  for (let i = 0; i < batch.length; i += 10) {
    const chunk = batch.slice(i, i + 10);
    try {
      const items = await fetchItems(chunk.map((r) => String(r.asin).toUpperCase()));
      for (const r of chunk) {
        const it = items.get(String(r.asin).toUpperCase());
        if (!it || !it.price) continue;
        checked++;
        const id = Number(r.id);
        if (it.price !== Number(r.currentPrice)) {
          const set: Partial<typeof products.$inferInsert> = {
            currentPrice: it.price,
            previousPrice: Number(r.currentPrice),
          };
          if (it.mrp && it.mrp >= it.price) set.mrp = it.mrp;
          await db.update(products).set(set).where(eq(products.id, id));
          await db.insert(priceHistory).values({ productId: id, price: it.price });
          changed++;
        } else {
          await db.update(products).set({ updatedAt: new Date() }).where(eq(products.id, id));
        }
      }
    } catch (e) {
      error = (e as Error).message;
      break;
    }
    if (i + 10 < batch.length) await new Promise((res) => setTimeout(res, 1100));
  }
  return { checked, changed, error };
}
