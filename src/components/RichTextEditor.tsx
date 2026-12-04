'use client';

import { useEffect, useRef, useState } from 'react';
import { renderMarkdown } from '@/lib/markdown';
import { isHtmlContent } from '@/lib/html';
import { uploadImage } from '@/lib/upload-client';
import { MediaPicker } from './MediaPicker';
import { ImageDetailsDialog } from './ImageDetailsDialog';
import type { MediaItem } from '@/lib/types';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Cleans pasted HTML (Word / Google Docs / web pages) down to simple tags.
function cleanPasted(node: Node): string {
  if (node.nodeType === 3) return esc(node.textContent || '');
  if (node.nodeType !== 1) return '';
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (['script', 'style', 'meta', 'link', 'head', 'title', 'iframe', 'object'].includes(tag)) return '';
  const inner = Array.from(el.childNodes).map(cleanPasted).join('');
  if (tag === 'b' && /font-weight:\s*normal/i.test(el.getAttribute('style') || '')) return inner;
  const rename: Record<string, string> = { b: 'strong', strong: 'strong', i: 'em', em: 'em', u: 'u', s: 's', strike: 's', del: 's' };
  if (rename[tag]) return `<${rename[tag]}>${inner}</${rename[tag]}>`;
  if (['p', 'h2', 'h3', 'h4', 'ul', 'ol', 'li', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td'].includes(tag)) return `<${tag}>${inner}</${tag}>`;
  if (tag === 'h1') return `<h2>${inner}</h2>`;
  if (tag === 'br') return '<br>';
  if (tag === 'a') {
    const h = el.getAttribute('href') || '';
    return h ? `<a href="${esc(h)}">${inner}</a>` : inner;
  }
  if (tag === 'img') {
    const src = el.getAttribute('src') || '';
    return /^https?:|^\//i.test(src) ? `<img src="${esc(src)}" alt="${esc(el.getAttribute('alt') || '')}">` : '';
  }
  return inner;
}

interface ProductOption {
  slug: string;
  title: string;
}

export function RichTextEditor({
  name,
  defaultValue = '',
  products = [],
  minHeight = 360,
}: {
  name: string;
  defaultValue?: string;
  products?: ProductOption[];
  minHeight?: number;
}) {
  const initial = useRef(!defaultValue || isHtmlContent(defaultValue) ? defaultValue : renderMarkdown(defaultValue));
  const edRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const saved = useRef<Range | null>(null);
  const editingAnchor = useRef<HTMLAnchorElement | null>(null);

  const [value, setValue] = useState(initial.current);
  const [source, setSource] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [newTab, setNewTab] = useState(false);
  const [sponsored, setSponsored] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [queue, setQueue] = useState<MediaItem[]>([]);
  const [img, setImg] = useState<{ el: HTMLImageElement; alt: string; title: string; align: string; width: string } | null>(null);

  useEffect(() => {
    if (edRef.current) edRef.current.innerHTML = initial.current;
    try {
      document.execCommand('defaultParagraphSeparator', false, 'p');
    } catch {
      // ignore
    }
  }, []);

  const sync = () => {
    if (edRef.current) setValue(edRef.current.innerHTML);
  };

  const saveSel = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && edRef.current?.contains(sel.anchorNode)) saved.current = sel.getRangeAt(0).cloneRange();
  };
  const restoreSel = () => {
    edRef.current?.focus();
    const sel = window.getSelection();
    if (sel && saved.current) {
      sel.removeAllRanges();
      sel.addRange(saved.current);
    }
  };

  const exec = (cmd: string, arg?: string) => {
    restoreSel();
    document.execCommand(cmd, false, arg);
    saveSel();
    sync();
  };

  const toggleSource = () => {
    setImg(null);
    if (source && edRef.current) edRef.current.innerHTML = value;
    else sync();
    setSource(!source);
  };

  const openLink = () => {
    saveSel();
    const sel = window.getSelection();
    let a: HTMLAnchorElement | null = null;
    if (sel?.anchorNode) {
      const n = sel.anchorNode.nodeType === 1 ? (sel.anchorNode as HTMLElement) : sel.anchorNode.parentElement;
      a = (n?.closest('a') as HTMLAnchorElement | null) ?? null;
    }
    editingAnchor.current = a;
    setLinkUrl(a?.getAttribute('href') || '');
    setNewTab(a?.getAttribute('target') === '_blank');
    setSponsored(/sponsored/.test(a?.getAttribute('rel') || ''));
    setLinkOpen(true);
  };

  const applyLink = () => {
    let url = linkUrl.trim();
    if (!url) return;
    if (!/^(https?:|mailto:|tel:|\/|#)/i.test(url)) url = 'https://' + url;
    restoreSel();
    let targets: HTMLAnchorElement[] = [];
    if (editingAnchor.current) {
      targets = [editingAnchor.current];
    } else {
      const sel = window.getSelection();
      if (!sel || sel.isCollapsed) document.execCommand('insertHTML', false, `<a href="#kf-new">${esc(url)}</a>`);
      else document.execCommand('createLink', false, '#kf-new');
      targets = Array.from(edRef.current?.querySelectorAll<HTMLAnchorElement>('a[href="#kf-new"]') || []);
    }
    for (const a of targets) {
      a.setAttribute('href', url);
      if (newTab) a.setAttribute('target', '_blank');
      else a.removeAttribute('target');
      const rel: string[] = [];
      if (sponsored) rel.push('sponsored', 'nofollow');
      if (newTab) rel.push('noopener');
      if (rel.length) a.setAttribute('rel', rel.join(' '));
      else a.removeAttribute('rel');
    }
    setLinkOpen(false);
    editingAnchor.current = null;
    sync();
  };

  const imgHtml = (m: MediaItem) =>
    `<img src="${esc(m.url)}" alt="${esc(m.alt || m.title)}" title="${esc(m.title)}">`;

  const insertMedia = (items: MediaItem[]) => {
    exec('insertHTML', items.map(imgHtml).join('') + '<p><br></p>');
  };

  const classOf = (el: HTMLImageElement, re: RegExp) => Array.from(el.classList).find((c) => re.test(c)) || '';

  const selectImage = (el: HTMLImageElement | null) => {
    edRef.current?.querySelectorAll('img.kf-sel').forEach((x) => x.classList.remove('kf-sel'));
    if (!el) {
      setImg(null);
      return;
    }
    el.classList.add('kf-sel');
    setImg({
      el,
      alt: el.getAttribute('alt') || '',
      title: el.getAttribute('title') || '',
      align: classOf(el, /^kf-(left|right|center)$/).replace('kf-', '') || 'none',
      width: classOf(el, /^kf-w-/).replace('kf-w-', '') || 'auto',
    });
  };

  const updateImg = (patch: Partial<{ alt: string; title: string; align: string; width: string }>) => {
    if (!img) return;
    const next = { ...img, ...patch };
    const el = img.el;
    el.setAttribute('alt', next.alt);
    if (next.title) el.setAttribute('title', next.title);
    else el.removeAttribute('title');
    ['kf-left', 'kf-right', 'kf-center'].forEach((c) => el.classList.remove(c));
    if (next.align !== 'none') el.classList.add(`kf-${next.align}`);
    ['kf-w-25', 'kf-w-50', 'kf-w-75', 'kf-w-100'].forEach((c) => el.classList.remove(c));
    if (next.width !== 'auto') el.classList.add(`kf-w-${next.width}`);
    setImg(next);
    sync();
  };

  const removeImg = () => {
    img?.el.remove();
    setImg(null);
    sync();
  };

  const onEditorClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    selectImage(t.tagName === 'IMG' ? (t as HTMLImageElement) : null);
  };

  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    setBusy(true);
    setError('');
    try {
      const added: MediaItem[] = [];
      for (const f of files) added.push(await uploadImage(f));
      setQueue(added); // each one opens the "Image details" popup (rename / alt text) before it is inserted
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const insertTable = () => {
    const ans = window.prompt('Table size (rows x columns)', '3x3');
    const m = ans?.match(/^(\d{1,2})\s*[x×*,]\s*(\d{1,2})$/i);
    if (!m) return;
    const rows = Number(m[1]);
    const cols = Number(m[2]);
    let html = '<table><thead><tr>' + Array.from({ length: cols }, (_, i) => `<th>Heading ${i + 1}</th>`).join('') + '</tr></thead><tbody>';
    for (let r = 1; r < rows; r++) html += '<tr>' + Array.from({ length: cols }, () => '<td>&nbsp;</td>').join('') + '</tr>';
    html += '</tbody></table><p><br></p>';
    exec('insertHTML', html);
  };

  const insertImageUrl = () => {
    const url = window.prompt('Image URL (https://… or /media/12)');
    if (url) exec('insertImage', url.trim());
  };

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const html = e.clipboardData.getData('text/html');
    if (!html) return;
    e.preventDefault();
    const doc = new DOMParser().parseFromString(html, 'text/html');
    exec('insertHTML', cleanPasted(doc.body));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openLink();
    }
  };

  const words = value.replace(/<[^>]*>/g, ' ').split(/\s+/).filter(Boolean).length;

  const Btn = ({ label, title, onClick, active }: { label: React.ReactNode; title: string; onClick: () => void; active?: boolean }) => (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={`h-8 min-w-8 rounded px-2 text-sm font-semibold transition cursor-pointer ${active ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-200'}`}
    >
      {label}
    </button>
  );
  const Sep = () => <span className="mx-1 h-5 w-px bg-slate-300" />;

  return (
    <div className="mt-1 overflow-hidden rounded-lg border border-slate-300 bg-white">
      <input type="hidden" name={name} value={value} />
      <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple className="hidden" onChange={onFiles} />

      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-slate-200 bg-slate-50 p-1.5">
        <select
          title="Paragraph style"
          disabled={source}
          defaultValue="p"
          onMouseDown={saveSel}
          onChange={(e) => {
            exec('formatBlock', `<${e.target.value}>`);
            e.target.value = 'p';
          }}
          className="h-8 rounded border border-slate-300 bg-white px-1 text-xs"
        >
          <option value="p">Paragraph</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
          <option value="h4">Heading 4</option>
          <option value="blockquote">Quote</option>
        </select>
        <Sep />
        <Btn label={<b>B</b>} title="Bold (Ctrl+B)" onClick={() => exec('bold')} />
        <Btn label={<i>I</i>} title="Italic (Ctrl+I)" onClick={() => exec('italic')} />
        <Btn label={<u>U</u>} title="Underline (Ctrl+U)" onClick={() => exec('underline')} />
        <Btn label={<s>S</s>} title="Strikethrough" onClick={() => exec('strikeThrough')} />
        <Sep />
        <Btn label="• List" title="Bullet list" onClick={() => exec('insertUnorderedList')} />
        <Btn label="1. List" title="Numbered list" onClick={() => exec('insertOrderedList')} />
        <Sep />
        <Btn label="⬅" title="Align left" onClick={() => exec('justifyLeft')} />
        <Btn label="⬌" title="Align center" onClick={() => exec('justifyCenter')} />
        <Btn label="➡" title="Align right" onClick={() => exec('justifyRight')} />
        <Sep />
        <Btn label="🔗 Link" title="Add / edit link (Ctrl+K)" onClick={openLink} active={linkOpen} />
        <Btn label="Unlink" title="Remove link" onClick={() => exec('unlink')} />
        <Sep />
        <Btn label={busy ? '…' : '🖼 Image'} title="Upload image" onClick={() => { saveSel(); fileRef.current?.click(); }} />
        <Btn label="📚 Library" title="Choose from media library" onClick={() => { saveSel(); setPickerOpen(true); }} />
        <Btn label="URL" title="Image from URL" onClick={() => { saveSel(); insertImageUrl(); }} />
        <Btn label="▦ Table" title="Insert table" onClick={() => { saveSel(); insertTable(); }} />
        <Btn label="―" title="Horizontal line" onClick={() => exec('insertHorizontalRule')} />
        <Sep />
        <Btn label="↶" title="Undo" onClick={() => exec('undo')} />
        <Btn label="↷" title="Redo" onClick={() => exec('redo')} />
        <Btn label="Clear" title="Clear formatting" onClick={() => exec('removeFormat')} />
        {products.length > 0 && (
          <>
            <Sep />
            <select
              title="Insert a live product card"
              disabled={source}
              defaultValue=""
              onMouseDown={saveSel}
              onChange={(e) => {
                if (e.target.value) exec('insertHTML', `<p>[[product:${e.target.value}]]</p><p><br></p>`);
                e.target.value = '';
              }}
              className="h-8 max-w-[170px] rounded border border-slate-300 bg-white px-1 text-xs"
            >
              <option value="">+ Product card…</option>
              {products.map((p) => (
                <option key={p.slug} value={p.slug}>{p.title.slice(0, 50)}</option>
              ))}
            </select>
          </>
        )}
        <span className="flex-1" />
        <Btn label="&lt;/&gt; HTML" title="Edit HTML source" onClick={toggleSource} active={source} />
      </div>

      {linkOpen && (
        <div className="flex flex-wrap items-center gap-3 border-b border-amber-200 bg-amber-50 p-3 text-xs">
          <input
            autoFocus
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                applyLink();
              }
            }}
            placeholder="https://… or /category/product-name"
            className="min-w-[240px] flex-1 rounded border border-slate-300 px-2 py-1.5"
          />
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={newTab} onChange={(e) => setNewTab(e.target.checked)} /> Open in new tab</label>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={sponsored} onChange={(e) => setSponsored(e.target.checked)} /> Affiliate link (nofollow sponsored)</label>
          <button type="button" onClick={applyLink} className="rounded bg-slate-900 px-3 py-1.5 font-bold text-white cursor-pointer">Apply</button>
          <button type="button" onClick={() => setLinkOpen(false)} className="font-semibold text-slate-600 cursor-pointer">Cancel</button>
        </div>
      )}

      {queue[0] && (
        <ImageDetailsDialog
          key={queue[0].id}
          item={queue[0]}
          confirmLabel="Save & insert"
          onCancel={() => setQueue([])}
          onDone={(m) => {
            insertMedia([m]);
            setQueue((q) => q.slice(1));
          }}
        />
      )}

      <MediaPicker
        open={pickerOpen}
        multiple
        onClose={() => setPickerOpen(false)}
        onPick={(items) => {
          setPickerOpen(false);
          insertMedia(items);
        }}
      />

      {img && !source && (
        <div className="flex flex-wrap items-end gap-3 border-b border-sky-200 bg-sky-50 p-3 text-xs">
          <label className="flex min-w-[180px] flex-1 flex-col font-semibold text-slate-700">
            Alt text (SEO)
            <input value={img.alt} onChange={(e) => updateImg({ alt: e.target.value })} placeholder="Describe the image" className="mt-1 rounded border border-slate-300 px-2 py-1.5 font-normal" />
          </label>
          <label className="flex min-w-[140px] flex-1 flex-col font-semibold text-slate-700">
            Title (tooltip)
            <input value={img.title} onChange={(e) => updateImg({ title: e.target.value })} className="mt-1 rounded border border-slate-300 px-2 py-1.5 font-normal" />
          </label>
          <label className="flex flex-col font-semibold text-slate-700">
            Align
            <select value={img.align} onChange={(e) => updateImg({ align: e.target.value })} className="mt-1 rounded border border-slate-300 px-2 py-1.5 font-normal">
              <option value="none">Default</option>
              <option value="left">Left (text wraps)</option>
              <option value="right">Right (text wraps)</option>
              <option value="center">Center</option>
            </select>
          </label>
          <label className="flex flex-col font-semibold text-slate-700">
            Width
            <select value={img.width} onChange={(e) => updateImg({ width: e.target.value })} className="mt-1 rounded border border-slate-300 px-2 py-1.5 font-normal">
              <option value="auto">Auto</option>
              <option value="25">25%</option>
              <option value="50">50%</option>
              <option value="75">75%</option>
              <option value="100">100%</option>
            </select>
          </label>
          <button type="button" onClick={removeImg} className="rounded border border-rose-200 bg-white px-3 py-1.5 font-bold text-rose-700 cursor-pointer">Remove</button>
          <button type="button" onClick={() => selectImage(null)} className="rounded bg-slate-900 px-3 py-1.5 font-bold text-white cursor-pointer">Done</button>
        </div>
      )}

      <div
        ref={edRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder="Start writing…"
        onInput={sync}
        onClick={onEditorClick}
        onBlur={() => { saveSel(); sync(); }}
        onKeyUp={saveSel}
        onMouseUp={saveSel}
        onPaste={onPaste}
        onKeyDown={onKeyDown}
        className={`kf-editor kf-prose px-5 py-4 ${source ? 'hidden' : ''}`}
        style={{ minHeight, maxHeight: '75vh', overflowY: 'auto' }}
      />
      {source && (
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          spellCheck={false}
          className="block w-full border-0 bg-slate-900 p-4 font-mono text-xs text-emerald-200 outline-none"
          style={{ minHeight }}
        />
      )}

      <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-500">
        <span>{words} words</span>
        {error && <span className="font-semibold text-rose-600">{error}</span>}
        <span>Tip: paste from Word or Google Docs; formatting is cleaned automatically.</span>
      </div>
    </div>
  );
}
