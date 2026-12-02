import type { Faq } from './types';

export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

export const num = (fd: FormData, k: string, def = 0) => {
  const raw = String(fd.get(k) ?? '').replace(/,/g, '').trim();
  if (raw === '') return def;
  const n = Number(raw);
  return Number.isFinite(n) ? n : def;
};

export const bool = (fd: FormData, k: string) => fd.get(k) === 'on';

export const lines = (fd: FormData, k: string) =>
  String(fd.get(k) ?? '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export function parseFaqs(text: string): Faq[] {
  const out: Faq[] = [];
  let cur: Faq | null = null;
  let inAnswer = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (/^q\s*:/i.test(line)) {
      cur = { q: line.replace(/^q\s*:\s*/i, ''), a: '' };
      inAnswer = false;
      out.push(cur);
    } else if (/^a\s*:/i.test(line) && cur) {
      cur.a = line.replace(/^a\s*:\s*/i, '');
      inAnswer = true;
    } else if (line && cur) {
      if (inAnswer) cur.a += (cur.a ? ' ' : '') + line;
      else cur.q += ' ' + line;
    }
  }
  return out.filter((f) => f.q && f.a);
}

export const faqsToText = (faqs: Faq[]) =>
  faqs.map((f) => `Q: ${f.q}\nA: ${f.a}`).join('\n\n');

export function parseSpecs(text: string): Record<string, string> {
  const specs: Record<string, string> = {};
  text.split('\n').forEach((line) => {
    const [k, ...rest] = line.split(':');
    if (k && rest.length > 0 && k.trim()) specs[k.trim()] = rest.join(':').trim();
  });
  return specs;
}

export const specsToText = (specs: Record<string, string>) =>
  Object.entries(specs)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
