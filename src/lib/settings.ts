import { cache } from 'react';
import { db } from '@/db';
import { settings } from '@/db/schema';

export type SettingType = 'text' | 'textarea' | 'url' | 'image';

export interface SettingDef {
  key: string;
  label: string;
  type: SettingType;
  group: string;
  help?: string;
  default: string;
}

export const SETTING_DEFS: SettingDef[] = [
  // ---- Site
  { key: 'site_name', label: 'Site name', type: 'text', group: 'Site', default: 'KitchenFlix.in' },
  { key: 'site_url', label: 'Site URL (no trailing slash)', type: 'url', group: 'Site', default: 'https://www.kitchenflix.in', help: 'Used in sitemap and SEO tags. Use the www address, exactly as people reach the site.' },
  { key: 'site_meta_title', label: 'Default meta title', type: 'text', group: 'Site', default: 'KitchenFlix.in — Home & Kitchen Appliances Scored for Indian Homes', help: 'Used as the homepage title and as the fallback title across the site.' },
  { key: 'organization_name', label: 'Organization name', type: 'text', group: 'Organization profile', default: 'KitchenFlix.in', help: 'The public name of your organization used in Organization structured data.' },
  { key: 'organization_logo', label: 'Organization logo', type: 'image', group: 'Organization profile', default: '', help: 'Choose the official logo used to identify your organization. A square image at least 112×112 pixels is recommended.' },
  { key: 'organization_same_as', label: 'Official social profiles (name | URL)', type: 'textarea', group: 'Organization profile', default: '', help: 'One per line, for example: Instagram | https://instagram.com/yourprofile. You can also enter a URL by itself. Only official profiles you manage.' },
  { key: 'contact_email', label: 'Public contact email', type: 'text', group: 'Organization profile', default: '' },
  { key: 'contact_phone', label: 'Public contact phone', type: 'text', group: 'Organization profile', default: '', help: 'Optional. Use a phone number that is publicly listed for your organization.' },
  { key: 'site_description', label: 'Default meta description', type: 'textarea', group: 'Site', default: 'Independent, India-first appliance research. Only models rated 4★ or higher by 100+ Amazon buyers, scored for Indian kitchens.' },
  { key: 'og_image', label: 'Default social share image', type: 'image', group: 'Site', default: '', help: 'Shown when a page is shared on WhatsApp/Facebook (1200×630 is best).' },
  { key: 'footer_about', label: 'Footer intro text', type: 'textarea', group: 'Site', default: 'Independent, India-first appliance research. We compare, score and track prices so you can buy the right product at a fair price.' },
  // ---- Homepage
  { key: 'hero_badge', label: 'Hero small badge', type: 'text', group: 'Homepage', default: 'Scored for Indian kitchens, not Western ones' },
  { key: 'hero_title', label: 'Hero title', type: 'text', group: 'Homepage', default: 'Find the right appliance for your Indian home' },
  { key: 'hero_subtitle', label: 'Hero subtitle', type: 'textarea', group: 'Homepage', default: 'Only models rated 4★ or higher by 100+ Amazon buyers, scored for kadhais, wet grinding, tadka smoke, and hard borewell water.' },
  { key: 'hero_primary_label', label: 'Hero button 1 text', type: 'text', group: 'Homepage', default: 'Compare Models Side-by-Side' },
  { key: 'hero_primary_url', label: 'Hero button 1 link', type: 'text', group: 'Homepage', default: '/compare' },
  { key: 'hero_secondary_label', label: 'Hero button 2 text', type: 'text', group: 'Homepage', default: 'View Price Drops' },
  { key: 'hero_secondary_url', label: 'Hero button 2 link', type: 'text', group: 'Homepage', default: '/#price-drops' },
  { key: 'trust_line', label: 'Trust line under hero', type: 'text', group: 'Homepage', default: 'No paid placements: we earn only from affiliate links.' },
  { key: 'banner_text', label: 'Seasonal banner text (leave empty to hide)', type: 'text', group: 'Homepage', default: '', help: 'e.g. "Buying a geyser for winter? Instant or storage, and what size for your bathroom."' },
  { key: 'banner_link1_label', label: 'Banner link 1 text', type: 'text', group: 'Homepage', default: '' },
  { key: 'banner_link1_url', label: 'Banner link 1 URL', type: 'text', group: 'Homepage', default: '' },
  { key: 'banner_link2_label', label: 'Banner link 2 text', type: 'text', group: 'Homepage', default: '' },
  { key: 'banner_link2_url', label: 'Banner link 2 URL', type: 'text', group: 'Homepage', default: '' },
  // ---- Affiliate
  { key: 'amazon_tag', label: 'Amazon Associates tag', type: 'text', group: 'Affiliate & prices', default: 'kitchenflix-21', help: 'If a product has an ASIN but no Amazon link, the link is built automatically with this tag.' },
  { key: 'affiliate_footer', label: 'Affiliate disclosure line (footer)', type: 'textarea', group: 'Affiliate & prices', default: 'As an Amazon Associate we earn from qualifying purchases. We also earn from Flipkart purchases. It costs you nothing extra and doesn’t affect our scores.' },
  { key: 'electricity_rate', label: 'Electricity rate (₹ per unit)', type: 'text', group: 'Affiliate & prices', default: '7', help: 'Used for the "running cost per hour" line on product pages.' },
  { key: 'budget_links', label: 'Budget links (footer)', type: 'textarea', group: 'Affiliate & prices', default: 'Mixer grinders under ₹3k | /mixer-grinders/under-3000\nAir fryers under ₹5k | /air-fryers/under-5000', help: 'One per line: Label | /link' },
  // ---- WhatsApp
  { key: 'whatsapp_url', label: 'WhatsApp channel URL', type: 'url', group: 'WhatsApp', default: '' },
  { key: 'whatsapp_title', label: 'WhatsApp box title', type: 'text', group: 'WhatsApp', default: 'Get deal alerts before big sales' },
  { key: 'whatsapp_text', label: 'WhatsApp box text', type: 'text', group: 'WhatsApp', default: 'Follow KitchenFlix.in on WhatsApp. It’s free, and you can unfollow any time.' },
  // ---- Author
  { key: 'author_name', label: 'Reviewer name', type: 'text', group: 'Author box', default: 'KitchenFlix Team' },
  { key: 'author_role', label: 'Reviewer role', type: 'text', group: 'Author box', default: 'Lead Reviewer' },
  { key: 'author_bio', label: 'Reviewer bio line', type: 'text', group: 'Author box', default: 'Data from Amazon, Flipkart and brand websites.' },
  { key: 'author_photo', label: 'Reviewer photo', type: 'image', group: 'Author box', default: '' },
  // ---- Tracking
  { key: 'ga_id', label: 'Google Analytics ID', type: 'text', group: 'Tracking & SEO', default: '', help: 'Looks like G-XXXXXXXXXX' },
  { key: 'gsc_verification', label: 'Google Search Console verification code', type: 'text', group: 'Tracking & SEO', default: '', help: 'Only the content="..." value.' },
];

export const DEFAULT_SETTINGS: Record<string, string> = Object.fromEntries(
  SETTING_DEFS.map((d) => [d.key, d.default])
);

export const getSettings = cache(async (): Promise<Record<string, string>> => {
  const out = { ...DEFAULT_SETTINGS };
  if (!process.env.DATABASE_URL) return out;
  try {
    const rows = await db.select().from(settings);
    for (const r of rows) {
      if (r.k in out && r.v !== null && r.v !== undefined) out[r.k] = r.v;
    }
  } catch {
    // settings table not created yet -> defaults
  }
  return out;
});

export function parseLinkLines(text: string): { label: string; url: string }[] {
  return text
    .split('\n')
    .map((l) => l.split('|').map((s) => s.trim()))
    .filter((p) => p.length >= 2 && p[0] && p[1])
    .map((p) => ({ label: p[0], url: p[1] }));
}

export function parseSocialProfileUrls(text: string): string[] {
  const urls = text.split(/\r?\n/).map((line) => {
    const parts = line.split('|');
    return (parts.length > 1 ? parts.slice(1).join('|') : parts[0]).trim();
  }).filter(Boolean);
  return [...new Set(urls.flatMap((value) => {
    try {
      const url = new URL(value);
      return !url.username && !url.password && (url.protocol === 'https:' || url.protocol === 'http:')
        ? [url.toString()]
        : [];
    } catch {
      return [];
    }
  }))];
}
