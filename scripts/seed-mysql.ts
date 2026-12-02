// Optional (needs SSH). Without SSH, use Admin → Dashboard → "Update database" and "Import sample products".
import 'dotenv/config';
import { db } from '../src/db';
import { categories, products, priceHistory } from '../src/db/schema';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '../src/lib/seed-data';
import { productFromSeed, productToRow } from '../src/lib/mappers';
import { ensureSchema } from '../src/lib/schema-sql';

async function main() {
  console.log('Updating tables…');
  const res = await ensureSchema();
  if (!res.ok) console.warn(res.errors);

  let order = 0;
  for (const cat of INITIAL_CATEGORIES) {
    await db
      .insert(categories)
      .values({ ...cat, sortOrder: order++ })
      .onDuplicateKeyUpdate({ set: { name: cat.name } });
  }
  for (const seed of INITIAL_PRODUCTS) {
    const { id: _i, updatedAt: _u, weekAgoPrice: _w, ...input } = productFromSeed(seed);
    const r = (await db.insert(products).values(productToRow(input)).onDuplicateKeyUpdate({ set: { currentPrice: input.currentPrice } })) as unknown as [{ insertId: number }];
    if (r[0].insertId) await db.insert(priceHistory).values({ productId: Number(r[0].insertId), price: input.currentPrice });
  }
  console.log('Done.');
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
