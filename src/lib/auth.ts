import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createHmac, timingSafeEqual } from 'crypto';

export const COOKIE_NAME = 'kitchenflix_admin_session';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

// The session cookie is signed with a key derived from ADMIN_PASSWORD, so it cannot be forged
// by typing "authenticated" into the browser. Changing ADMIN_PASSWORD logs everyone out.
const sign = (payload: string) =>
  createHmac('sha256', 'kitchenflix:' + (process.env.ADMIN_PASSWORD || ''))
    .update(payload)
    .digest('hex');

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD || '';
  if (!expected) return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function makeToken(): string {
  const payload = String(Date.now() + WEEK_MS);
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token?: string): boolean {
  if (!token || !adminConfigured()) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (sig.length !== expected.length) return false;
  if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  return Number(payload) > Date.now();
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return verifyToken(store.get(COOKIE_NAME)?.value);
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin');
}

export async function assertAdmin() {
  if (!(await isAdmin())) throw new Error('Unauthorized');
}
