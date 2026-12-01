'use server';

import { cookies } from 'next/headers';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db } from '@/db';
import { products } from '@/db/schema';
import { calculateIndianKitchenScore } from '@/lib/scoring';
import { INITIAL_CATEGORIES } from '@/lib/seed-data';

const COOKIE_NAME = 'kitchenflix_admin_session';

export async function loginAdmin(formData: FormData) {
  const password = String(formData.get('password') || '');
  const expected = process.env.ADMIN_PASSWORD || 'admin123';

  if (password !== expected) {
    return { error: 'Incorrect admin password.' };
  }

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, 'authenticated', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  revalidatePath('/admin');
  return { success: true };
}

export async function logoutAdmin() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
  revalidatePath('/admin');
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export async function saveProductAction(formData: FormData) {
  const cookieStore = await cookies();
  if (cookieStore.get(COOKIE_NAME)?.value !== 'authenticated') {
    throw new Error('Unauthorized');
  }

  const idRaw = String(formData.get('id') || '').trim();
  const title = String(formData.get('title') || '').trim();
  const brand = String(formData.get('brand') || '').trim();
  const categorySlug = String(formData.get('categorySlug') || 'air-fryers').trim();
  const categoryObj = INITIAL_CATEGORIES.find((c) => c.slug === categorySlug);
  const categoryName = categoryObj ? categoryObj.name : categorySlug;

  const currentPrice = Number(formData.get('currentPrice') || 0);
  const previousPrice = Number(formData.get('previousPrice') || currentPrice);
  const mrp = Number(formData.get('mrp') || previousPrice);
  const lowestInDays = Number(formData.get('lowestInDays') || 30);
  const amazonRating = String(formData.get('amazonRating') || '4.3');
  const amazonReviewCount = Number(formData.get('amazonReviewCount') || 150);
  const affiliateUrl = String(formData.get('affiliateUrl') || '').trim();
  const verdict = String(formData.get('verdict') || '').trim();
  const isEditorPick = formData.get('isEditorPick') === 'on';

  const score = calculateIndianKitchenScore({
    indianCookingFit: Number(formData.get('indianCookingFit') || 88),
    spaceFit: Number(formData.get('spaceFit') || 85),
    powerVoltage: Number(formData.get('powerVoltage') || 85),
    serviceWarranty: Number(formData.get('serviceWarranty') || 85),
    valueForMoney: Number(formData.get('valueForMoney') || 88),
  });

  const pros = String(formData.get('pros') || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const cons = String(formData.get('cons') || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  // Parse "Key: Value" lines into specs JSON
  const specs: Record<string, string> = {};
  String(formData.get('specs') || '')
    .split('\n')
    .forEach((line) => {
      const [k, ...rest] = line.split(':');
      if (k && rest.length > 0) {
        specs[k.trim()] = rest.join(':').trim();
      }
    });

  const payload = {
    slug: String(formData.get('slug') || '').trim() || slugify(title),
    categorySlug,
    categoryName,
    brand,
    title,
    asin: String(formData.get('asin') || '').trim(),
    isEditorPick,
    amazonRating,
    amazonReviewCount,
    currentPrice,
    previousPrice,
    mrp,
    lowestInDays,
    affiliateUrl,
    specs,
    score,
    pros,
    cons,
    verdict,
  };

  if (idRaw) {
    await db.update(products).set(payload).where(eq(products.id, Number(idRaw)));
  } else {
    await db.insert(products).values(payload);
  }

  revalidatePath('/');
  revalidatePath('/compare');
  revalidatePath(`/category/${categorySlug}`);
  revalidatePath(`/product/${payload.slug}`);
  revalidatePath('/admin');
}

export async function deleteProductAction(formData: FormData) {
  const cookieStore = await cookies();
  if (cookieStore.get(COOKIE_NAME)?.value !== 'authenticated') {
    throw new Error('Unauthorized');
  }

  const id = Number(formData.get('id'));
  if (!id) return;

  await db.delete(products).where(eq(products.id, id));
  revalidatePath('/');
  revalidatePath('/compare');
  revalidatePath('/admin');
}
