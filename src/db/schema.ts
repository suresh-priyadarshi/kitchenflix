import {
  mysqlTable,
  serial,
  varchar,
  text,
  int,
  decimal,
  boolean,
  timestamp,
} from 'drizzle-orm/mysql-core';

export interface IndianKitchenScore {
  indianCookingFit: number; // 35%
  spaceFit: number; // 20%
  powerVoltage: number; // 20%
  serviceWarranty: number; // 15%
  valueForMoney: number; // 10%
  totalScore: number; // weighted total out of 100
}

// NOTE: every JSON-ish column is stored as TEXT/LONGTEXT and parsed by src/lib/mappers.ts.
// That works the same on MySQL and MariaDB (Hostinger can use either).

export const categories = mysqlTable('categories', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 120 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  groupName: varchar('group_name', { length: 60 }).notNull(), // Cooking | Kitchen | Home
  startingPrice: int('starting_price').default(0).notNull(),
  intro: text('intro'),
  faqs: text('faqs'),
  seoTitle: varchar('seo_title', { length: 255 }).default('').notNull(),
  seoDescription: varchar('seo_description', { length: 300 }).default('').notNull(),
  sortOrder: int('sort_order').default(0).notNull(),
  image: text('image'),
  icon: varchar('icon', { length: 16 }).default('').notNull(),
  iconSvg: text('icon_svg'),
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
  badge: varchar('badge', { length: 40 }).default('').notNull(),
  isPublished: boolean('is_published').default(true).notNull(),
  amazonRating: decimal('amazon_rating', { precision: 2, scale: 1 }).default('4.3').notNull(),
  amazonReviewCount: int('amazon_review_count').default(100).notNull(),
  currentPrice: int('current_price').notNull(),
  previousPrice: int('previous_price').notNull(),
  mrp: int('mrp').notNull(),
  lowestInDays: int('lowest_in_days').default(0).notNull(),
  affiliateUrl: text('affiliate_url').notNull(),
  flipkartPrice: int('flipkart_price'),
  flipkartUrl: text('flipkart_url'),
  specs: text('specs').notNull(),
  score: text('score').notNull(),
  pros: text('pros').notNull(),
  cons: text('cons').notNull(),
  verdict: text('verdict').notNull(),
  bestFor: varchar('best_for', { length: 255 }).default('').notNull(),
  goodFit: text('good_fit'),
  skipIf: text('skip_if'),
  careTips: text('care_tips'),
  faqs: text('faqs'),
  images: text('images'),
  details: text('details'),
  warranty: varchar('warranty', { length: 120 }).default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const posts = mysqlTable('posts', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 200 }).notNull().unique(),
  title: varchar('title', { length: 255 }).notNull(),
  excerpt: text('excerpt'),
  content: text('content'),
  categorySlug: varchar('category_slug', { length: 120 }).default('').notNull(),
  coverImage: text('cover_image'),
  isPublished: boolean('is_published').default(true).notNull(),
  featured: boolean('featured').default(false).notNull(),
  publishedAt: timestamp('published_at').defaultNow().notNull(),
  seoTitle: varchar('seo_title', { length: 255 }).default('').notNull(),
  seoDescription: varchar('seo_description', { length: 300 }).default('').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const pages = mysqlTable('pages', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 160 }).notNull().unique(),
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content'),
  seoDescription: varchar('seo_description', { length: 300 }).default('').notNull(),
  inFooter: boolean('in_footer').default(true).notNull(),
  sortOrder: int('sort_order').default(0).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
});

export const settings = mysqlTable('settings', {
  k: varchar('k', { length: 100 }).primaryKey(),
  v: text('v'),
});

export const priceHistory = mysqlTable('price_history', {
  id: serial('id').primaryKey(),
  productId: int('product_id').notNull(),
  price: int('price').notNull(),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
});
