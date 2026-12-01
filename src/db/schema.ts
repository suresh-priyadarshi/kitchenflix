import {
  mysqlTable,
  serial,
  varchar,
  text,
  int,
  decimal,
  boolean,
  timestamp,
  json,
} from 'drizzle-orm/mysql-core';

export interface IndianKitchenScore {
  indianCookingFit: number; // 35%
  spaceFit: number;         // 20%
  powerVoltage: number;     // 20%
  serviceWarranty: number;  // 15%
  valueForMoney: number;    // 10%
  totalScore: number;       // weighted total out of 100
}

export const categories = mysqlTable('categories', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 120 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  groupName: varchar('group_name', { length: 60 }).notNull(), // Cooking | Kitchen | Home
  startingPrice: int('starting_price').default(0).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const products = mysqlTable('products', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 180 }).notNull().unique(),
  categorySlug: varchar('category_slug', { length: 120 }).notNull(),
  categoryName: varchar('category_name', { length: 120 }).notNull(),
  brand: varchar('brand', { length: 100 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  asin: varchar('asin', { length: 32 }).default(''),
  isEditorPick: boolean('is_editor_pick').default(false).notNull(),
  amazonRating: decimal('amazon_rating', { precision: 2, scale: 1 }).default('4.3').notNull(),
  amazonReviewCount: int('amazon_review_count').default(100).notNull(),
  currentPrice: int('current_price').notNull(),
  previousPrice: int('previous_price').notNull(),
  mrp: int('mrp').notNull(),
  lowestInDays: int('lowest_in_days').default(30).notNull(),
  affiliateUrl: text('affiliate_url').notNull(),
  specs: json('specs').$type<Record<string, string>>().notNull(),
  score: json('score').$type<IndianKitchenScore>().notNull(),
  pros: json('pros').$type<string[]>().notNull(),
  cons: json('cons').$type<string[]>().notNull(),
  verdict: text('verdict').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});
