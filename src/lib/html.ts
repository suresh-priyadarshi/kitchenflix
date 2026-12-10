// HTML helpers for the rich-text editor. Pure TypeScript (safe to import on server and client).
import { renderMarkdown } from './markdown';

const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 's', 'strike', 'del', 'sup', 'sub', 'code', 'pre',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'a', 'blockquote', 'img', 'hr',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'span', 'div',
]);
const VOID_TAGS = new Set(['br', 'hr', 'img']);
const REL_OK = new Set(['nofollow', 'sponsored', 'noopener', 'noreferrer', 'ugc']);

export const isHtmlContent = (s: string) =>
  /<(p|h[1-6]|ul|ol|li|div|blockquote|table|img|br|strong|em|a|hr|b|i|u)\b[^>]*>/i.test(s || '');

const escAttr = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Returns a safe URL or null. Rejects javascript:, data: and entity-obfuscated schemes.
function safeUrl(raw: string): string | null {
  const decoded = raw.replace(/&amp;/g, '&');
  if (/&#|&[a-z0-9]+;/i.test(decoded)) return null;
  const t = decoded.replace(/[\u0000-\u0020\u007f]+/g, '');
  if (!t) return null;
  if (/^(https?:\/\/|\/(?!\/)|#|mailto:|tel:)/i.test(t)) return decoded.trim();
  return null;
}

function cleanAttrs(tag: string, attrString: string): string {
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  const attrs: Record<string, string> = {};
  let m: RegExpExecArray | null;
  while ((m = re.exec(attrString))) {
    attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  const out: string[] = [];

  if (tag === 'a') {
    const href = attrs.href !== undefined ? safeUrl(attrs.href) : null;
    if (href) out.push(`href="${escAttr(href)}"`);
    const newTab = attrs.target === '_blank';
    const rel = new Set((attrs.rel || '').toLowerCase().split(/\s+/).filter((x) => REL_OK.has(x)));
    if (newTab) {
      out.push('target="_blank"');
      rel.add('noopener');
    }
    if (rel.size) out.push(`rel="${[...rel].join(' ')}"`);
  } else if (tag === 'img') {
    const src = attrs.src !== undefined ? safeUrl(attrs.src) : null;
    if (src) out.push(`src="${escAttr(src)}"`);
    out.push(`alt="${escAttr(attrs.alt || '')}"`);
    if (attrs.title) out.push(`title="${escAttr(attrs.title.slice(0, 255))}"`);
    const cls = (attrs.class || '')
      .split(/\s+/)
      .filter((c) => /^kf-(left|right|center|w-(25|50|75|100))$/.test(c));
    if (cls.length) out.push(`class="${cls.join(' ')}"`);
    out.push('loading="lazy"');
  } else if (tag === 'td' || tag === 'th') {
    if (/^\d{1,2}$/.test(attrs.colspan || '')) out.push(`colspan="${attrs.colspan}"`);
    if (/^\d{1,2}$/.test(attrs.rowspan || '')) out.push(`rowspan="${attrs.rowspan}"`);
  }

  // Keep only the known wrapper class used to make wide content tables scroll safely.
  if (tag === 'div' && attrs.class?.split(/\s+/).includes('kf-table')) {
    out.push('class="kf-table"');
  }

  const align = (attrs.style || '').match(/text-align\s*:\s*(left|center|right|justify)/i);
  if (align && !VOID_TAGS.has(tag)) out.push(`style="text-align:${align[1].toLowerCase()}"`);

  return out.length ? ' ' + out.join(' ') : '';
}

function sanitizeOnce(input: string): string {
  let s = input.replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<(script|style|iframe|object|embed|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '');
  s = s.replace(/<\/?(?:script|style|iframe|object|embed|noscript|template|svg|math|form|input|button|textarea|select|link|meta|base)\b[^>]*>/gi, '');
  return s.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b([^<>]*)>/g, (_m, close: string, rawTag: string, attrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (close) return VOID_TAGS.has(tag) ? '' : `</${tag}>`;
    return `<${tag}${cleanAttrs(tag, attrs)}>`;
  });
}

export function sanitizeHtml(input: string): string {
  let prev = input || '';
  for (let i = 0; i < 4; i++) {
    const next = sanitizeOnce(prev);
    if (next === prev) break;
    prev = next;
  }
  const text = prev.replace(/<[^>]*>/g, '').replace(/&nbsp;|\s/g, '');
  if (!text && !/<img\b/i.test(prev)) return '';
  return prev.trim();
}

// Content can be HTML (from the editor) or older Markdown posts.
export function renderContent(src: string): string {
  if (!src) return '';
  if (!isHtmlContent(src)) return renderMarkdown(src);

  // The rich text editor emits plain table elements. Wrap those after sanitizing so
  // the public table styles can provide a bounded horizontal scroll area on phones.
  const safe = sanitizeHtml(src);
  return safe.replace(
    /(<div class="kf-table">[\s\S]*?<\/div>)|(<table\b[\s\S]*?<\/table>)/gi,
    (match, wrapped: string | undefined, table: string | undefined) =>
      wrapped || `<div class="kf-table">${table}</div>`
  );
}
