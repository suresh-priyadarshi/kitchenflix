// Safe inline-SVG sanitizer for category icons (pure TS, usable on server and in the browser).
// Only simple drawing elements and attributes are kept: no scripts, styles, links, images or events.

const TAGS: Record<string, string> = {
  svg: 'svg', g: 'g', path: 'path', circle: 'circle', ellipse: 'ellipse', rect: 'rect', line: 'line',
  polyline: 'polyline', polygon: 'polygon', defs: 'defs', title: 'title',
  lineargradient: 'linearGradient', radialgradient: 'radialGradient', stop: 'stop', clippath: 'clipPath', mask: 'mask',
};

const ATTRS: Record<string, string> = {
  viewbox: 'viewBox', d: 'd', fill: 'fill', stroke: 'stroke', 'stroke-width': 'stroke-width',
  'stroke-linecap': 'stroke-linecap', 'stroke-linejoin': 'stroke-linejoin', 'stroke-miterlimit': 'stroke-miterlimit',
  'stroke-dasharray': 'stroke-dasharray', 'stroke-dashoffset': 'stroke-dashoffset', 'fill-rule': 'fill-rule',
  'clip-rule': 'clip-rule', opacity: 'opacity', 'fill-opacity': 'fill-opacity', 'stroke-opacity': 'stroke-opacity',
  cx: 'cx', cy: 'cy', r: 'r', rx: 'rx', ry: 'ry', x: 'x', y: 'y', x1: 'x1', y1: 'y1', x2: 'x2', y2: 'y2',
  width: 'width', height: 'height', points: 'points', transform: 'transform', id: 'id',
  offset: 'offset', 'stop-color': 'stop-color', 'stop-opacity': 'stop-opacity',
  gradientunits: 'gradientUnits', gradienttransform: 'gradientTransform', 'clip-path': 'clip-path', mask: 'mask',
  xmlns: 'xmlns',
};

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function safeValue(v: string): string | null {
  const t = v.trim();
  if (t.length > 2000) return null;
  if (/javascript:|data:|expression\s*\(|@import|<|>/i.test(t)) return null;
  const urls = t.match(/url\(([^)]*)\)/gi) || [];
  for (const u of urls) if (!/^url\(\s*['"]?#[\w-]+['"]?\s*\)$/i.test(u)) return null;
  return t;
}

function once(input: string): string {
  let s = input;
  s = s.replace(/<\?[\s\S]*?\?>/g, '').replace(/<!DOCTYPE[^>]*>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  s = s.replace(/<(script|style|foreignObject|image|use|a|animate\w*|set|iframe|object|embed|text|tspan|filter)\b[\s\S]*?<\/\1\s*>/gi, '');
  s = s.replace(/<\/?(?:script|style|foreignObject|image|use|a|animate\w*|set|iframe|object|embed|text|tspan|filter)\b[^>]*>/gi, '');

  return s.replace(/<(\/?)([a-zA-Z][a-zA-Z0-9]*)([^<>]*?)(\/?)>/g, (_m, close: string, raw: string, attrs: string, selfClose: string) => {
    const tag = TAGS[raw.toLowerCase()];
    if (!tag) return '';
    if (close) return `</${tag}>`;

    const out: string[] = [];
    const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(attrs))) {
      const name = ATTRS[m[1].toLowerCase()];
      if (!name) continue;
      const value = safeValue((m[2] ?? m[3] ?? '').replace(/&amp;/g, '&'));
      if (value === null) continue;
      out.push(`${name}="${esc(value)}"`);
    }
    return `<${tag}${out.length ? ' ' + out.join(' ') : ''}${selfClose ? '/' : ''}>`;
  });
}

export function sanitizeSvg(input: string): string {
  const raw = (input || '').trim();
  if (raw.length > 30000) return '';
  const start = raw.search(/<svg\b/i);
  const end = raw.toLowerCase().lastIndexOf('</svg>');
  if (start < 0 || end < 0) return '';

  let prev = raw.slice(start, end + 6);
  for (let i = 0; i < 4; i++) {
    const next = once(prev);
    if (next === prev) break;
    prev = next;
  }
  if (!/^<svg\b/.test(prev) || !/<\/svg>$/.test(prev)) return '';

  // make the root scalable: keep viewBox (or build it from width/height) and drop fixed sizes
  const rootMatch = prev.match(/^<svg([^>]*)>/);
  if (!rootMatch) return '';
  let rootAttrs = rootMatch[1];
  const w = rootAttrs.match(/\swidth="([\d.]+)(?:px)?"/);
  const h = rootAttrs.match(/\sheight="([\d.]+)(?:px)?"/);
  if (!/\sviewBox="/.test(rootAttrs) && w && h) rootAttrs += ` viewBox="0 0 ${w[1]} ${h[1]}"`;
  rootAttrs = rootAttrs.replace(/\s(width|height)="[^"]*"/g, '');
  if (!/\sxmlns="/.test(rootAttrs)) rootAttrs += ' xmlns="http://www.w3.org/2000/svg"';
  return `<svg${rootAttrs}>` + prev.slice(rootMatch[0].length);
}
