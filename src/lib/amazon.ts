// Amazon import helpers.
// - ASIN / URL parsing and affiliate-link building always work (no API needed).
// - Product search / details / price refresh use Amazon's official Creators API
//   (the old PA-API was shut down on 15 May 2026). It needs credentials in env vars and an
//   Associates account that is eligible (Amazon requires ~10 qualifying sales in the last 30 days).
// We deliberately do NOT scrape amazon.in pages: it breaks Amazon's terms and gets blocked.

import { getSettings } from './settings';

export interface AmazonItem {
  asin: string;
  title: string;
  brand: string;
  features: string[];
  images: string[];
  price: number | null;
  mrp: number | null;
  url: string;
}

const TOKEN_URLS: Record<string, string> = {
  '3.1': 'https://api.amazon.com/auth/o2/token',
  '3.2': 'https://api.amazon.co.uk/auth/o2/token',
  '3.3': 'https://api.amazon.co.jp/auth/o2/token',
};

export const amazonConfigured = () =>
  Boolean(process.env.AMAZON_CREDENTIAL_ID && process.env.AMAZON_CREDENTIAL_SECRET);

export const buildAmazonUrl = (asin: string, tag: string) =>
  `https://www.amazon.in/dp/${asin}${tag ? `?tag=${tag}` : ''}`;

// ---------------------------------------------------------------------------
// ASIN / URL parsing
// ---------------------------------------------------------------------------
const ASIN_IN_URL = /(?:\/dp\/|\/gp\/product\/|\/gp\/aw\/d\/|\/product-reviews\/|\/exec\/obidos\/ASIN\/)([A-Z0-9]{10})(?:[/?#]|$)/i;

export function extractAsin(input: string): string | null {
  const t = input.trim();
  if (/^[A-Z0-9]{10}$/i.test(t) && /\d/.test(t)) return t.toUpperCase();
  const m = t.match(ASIN_IN_URL) || t.match(/[?&]asin=([A-Z0-9]{10})/i);
  return m ? m[1].toUpperCase() : null;
}

const SHORT_HOSTS = ['amzn.in', 'amzn.to', 'a.co', 'amzn.eu', 'amzn.com'];

export async function asinFromInput(input: string): Promise<string | null> {
  const direct = extractAsin(input);
  if (direct) return direct;
  try {
    const u = new URL(input.trim());
    if (SHORT_HOSTS.includes(u.hostname.replace(/^www\./, ''))) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      const res = await fetch(u.toString(), { redirect: 'follow', signal: ctrl.signal });
      clearTimeout(timer);
      return extractAsin(res.url);
    }
  } catch {
    // not a URL
  }
  return null;
}

// ---------------------------------------------------------------------------
// Creators API
// ---------------------------------------------------------------------------
let cached: { token: string; exp: number } | null = null;

async function getToken(): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const version = (process.env.AMAZON_CREDENTIAL_VERSION || '3.2').trim();
  const url = process.env.AMAZON_TOKEN_URL || TOKEN_URLS[version.slice(0, 3)];
  if (!url) throw new Error(`Unsupported credential version "${version}". Create a 3.x credential in Associates Central.`);

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: process.env.AMAZON_CREDENTIAL_ID || '',
      client_secret: process.env.AMAZON_CREDENTIAL_SECRET || '',
      scope: 'creatorsapi::default',
    }),
  });
  const data = (await res.json().catch(() => ({}))) as { access_token?: string; expires_in?: number; error?: string; error_description?: string };
  if (!res.ok || !data.access_token) {
    throw new Error(`Amazon login failed (${res.status}): ${data.error_description || data.error || 'check AMAZON_CREDENTIAL_ID / SECRET / VERSION'}`);
  }
  cached = { token: data.access_token, exp: Date.now() + (data.expires_in || 3600) * 1000 };
  return cached.token;
}

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

async function call(op: 'getItems' | 'searchItems', body: Json): Promise<Json> {
  const token = await getToken();
  const s = await getSettings();
  const marketplace = process.env.AMAZON_MARKETPLACE || 'www.amazon.in';
  const res = await fetch(`https://creatorsapi.amazon/catalog/v1/${op}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'x-marketplace': marketplace,
    },
    body: JSON.stringify({ ...body, marketplace, partnerTag: s.amazon_tag }),
  });
  const text = await res.text();
  let json: Json = {};
  try {
    json = JSON.parse(text);
  } catch {
    // keep text for error
  }
  if (!res.ok) {
    const msg = String(json.message || json.Message || json.errors?.[0]?.message || text).slice(0, 300);
    if (/AssociateNotEligible/i.test(text)) {
      throw new Error('Amazon says this Associates account is not eligible for the API yet (it needs recent qualifying sales).');
    }
    throw new Error(`Amazon API error ${res.status}: ${msg}`);
  }
  return json;
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v.replace(/[^0-9.]/g, '')) : Number(v);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};

// Tolerant mapper: Amazon's field names are read from several likely locations.
export function mapItem(raw: Json): AmazonItem {
  const listing = raw.offersV2?.listings?.[0] ?? raw.offers?.listings?.[0] ?? {};
  const price = num(listing.price?.money?.amount ?? listing.price?.amount ?? listing.price?.displayAmount);
  const basis = num(
    listing.price?.savingBasis?.money?.amount ?? listing.price?.savingBasis?.amount ?? listing.savingBasis?.money?.amount
  );
  const images: string[] = [];
  const add = (u?: string) => {
    if (u && !images.includes(u)) images.push(u);
  };
  add(raw.images?.primary?.large?.url ?? raw.images?.primary?.medium?.url);
  for (const v of raw.images?.variants ?? []) add(v?.large?.url ?? v?.medium?.url);

  return {
    asin: String(raw.asin || '').toUpperCase(),
    title: String(raw.itemInfo?.title?.displayValue || ''),
    brand: String(raw.itemInfo?.byLineInfo?.brand?.displayValue || raw.itemInfo?.byLineInfo?.manufacturer?.displayValue || ''),
    features: (raw.itemInfo?.features?.displayValues as string[] | undefined) ?? [],
    images,
    price,
    mrp: basis,
    url: String(raw.detailPageURL || ''),
  };
}

const FULL_RESOURCES = [
  'images.primary.large',
  'images.variants.large',
  'itemInfo.title',
  'itemInfo.byLineInfo',
  'itemInfo.features',
  'offersV2.listings.price',
];
const PRICE_RESOURCES = ['itemInfo.title', 'offersV2.listings.price'];

export async function fetchItems(asins: string[], full = false): Promise<Map<string, AmazonItem>> {
  const out = new Map<string, AmazonItem>();
  if (!asins.length) return out;
  const json = await call('getItems', {
    itemIds: asins.slice(0, 10),
    itemIdType: 'ASIN',
    resources: full ? FULL_RESOURCES : PRICE_RESOURCES,
  });
  for (const raw of json.itemsResult?.items ?? []) {
    const it = mapItem(raw);
    if (it.asin) out.set(it.asin, it);
  }
  return out;
}

export async function searchItems(keywords: string): Promise<AmazonItem[]> {
  const json = await call('searchItems', {
    keywords,
    itemCount: 10,
    resources: ['images.primary.large', 'itemInfo.title', 'itemInfo.byLineInfo', 'offersV2.listings.price'],
  });
  return (json.searchResult?.items ?? []).map(mapItem);
}
