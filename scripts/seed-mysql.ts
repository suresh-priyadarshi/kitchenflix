import 'dotenv/config';
import { db } from '../src/db';
import { categories, products } from '../src/db/schema';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '../src/lib/seed-data';

async function main() {
  console.log('Seeding KitchenFlix Hostinger MySQL database...');

  for (const cat of INITIAL_CATEGORIES) {
    await db
      .insert(categories)
      .values(cat)
      .onDuplicateKeyUpdate({ set: { name: cat.name, startingPrice: cat.startingPrice } });
  }

  for (const prod of INITIAL_PRODUCTS) {
    await db
      .insert(products)
      .values(prod)
      .onDuplicateKeyUpdate({ set: { currentPrice: prod.currentPrice } });
  }

  console.log('Done! Seeded categories and initial products.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
