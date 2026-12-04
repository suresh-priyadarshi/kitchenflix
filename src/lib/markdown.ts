// Tiny, safe Markdown -> HTML renderer (no dependencies). All text is HTML-escaped first.
// Supports: # headings, **bold**, *italic*, `code`, [links](url), ![images](url), lists,
// > quotes, --- rules and | tables |.

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const safeUrl = (u: string) => (/^(https?:\/\/|\/|#|mailto:)/i.test(u.trim()) ? u.trim() : '#');

function inline(raw: string): string {
  let s = esc(raw);
  s = s.replace(
    /!\[([^\]]*)\]\(([^)\s]+)\)/g,
    (_m, alt: string, url: string) => `<img src="${safeUrl(url)}" alt="${alt}" loading="lazy" />`
  );
  s = s.replace(
    /\[([^\]]+)\]\(([^)\s]+)\)/g,
    (_m, text: string, url: string) => {
      const u = safeUrl(url);
      const external = /^https?:\/\//i.test(u);
      return `<a href="${u}"${external ? ' target="_blank" rel="nofollow noopener"' : ''}>${text}</a>`;
    }
  );
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  return s;
}

const isTableRow = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isTableSep = (l: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l);
const cells = (l: string) =>
  l
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

export function renderMarkdown(src: string): string {
  const lines = (src || '').replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    const h = line.match(/^(#{1,4})\s+(.+)$/);
    if (h) {
      const level = Math.min(h[1].length + 1, 5); // # becomes h2 (the page title is the h1)
      out.push(`<h${level}>${inline(h[2])}</h${level}>`);
      i++;
      continue;
    }

    if (/^\s*(---+|\*\*\*+)\s*$/.test(line)) {
      out.push('<hr />');
      i++;
      continue;
    }

    if (isTableRow(line) && i + 1 < lines.length && isTableSep(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(cells(lines[i]));
        i++;
      }
      out.push(
        `<div class="kf-table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table></div>`
      );
      continue;
    }

    if (/^\s*>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        buf.push(lines[i].replace(/^\s*>\s?/, ''));
        i++;
      }
      out.push(`<blockquote>${inline(buf.join(' '))}</blockquote>`);
      continue;
    }

    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*[-*]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*\d+[.)]\s+/, ''))}</li>`);
        i++;
      }
      out.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|\s*>|\s*[-*]\s+|\s*\d+[.)]\s+|\s*---+\s*$)/.test(lines[i]) &&
      !isTableRow(lines[i])
    ) {
      para.push(lines[i].trim());
      i++;
    }
    if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`);
    else i++;
  }

  return out.join('\n');
}

// Splits content on product-card markers so the page can render a live product card there.
// Works for editor HTML (<p>[[product:slug]]</p>, even when the whole post is one line) and for
// Markdown (a line with only [[product:slug]]).
export type ContentPart = { type: 'md'; text: string } | { type: 'product'; slug: string };

const INLINE_OPEN = '(?:<(?:strong|em|b|i|u|span)[^>]*>\\s*)*';
const INLINE_CLOSE = '(?:\\s*</(?:strong|em|b|i|u|span)>)*';
const EMBED_RE = new RegExp(
  '<(?:p|div)[^>]*>\\s*' + INLINE_OPEN + '\\[\\[product:([a-z0-9-]+)\\]\\]' + INLINE_CLOSE + '(?:\\s*<br\\s*/?>)*\\s*</(?:p|div)>' +
    '|^[ \\t]*\\[\\[product:([a-z0-9-]+)\\]\\][ \\t]*$',
  'gim'
);

export function splitProductEmbeds(src: string): ContentPart[] {
  const parts: ContentPart[] = [];
  const text = src || '';
  const re = new RegExp(EMBED_RE.source, EMBED_RE.flags);
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push({ type: 'md', text: text.slice(last, m.index) });
    parts.push({ type: 'product', slug: (m[1] || m[2]).toLowerCase() });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ type: 'md', text: text.slice(last) });
  return parts;
}
