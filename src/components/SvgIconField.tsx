'use client';

import { useState } from 'react';
import { sanitizeSvg } from '@/lib/svg';

export function SvgIconField({ name, defaultValue = '' }: { name: string; defaultValue?: string }) {
  const [value, setValue] = useState(defaultValue);
  const clean = sanitizeSvg(value);
  const invalid = value.trim() !== '' && clean === '';

  return (
    <div className="mt-1 space-y-2">
      <textarea
        name={name}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        rows={4}
        spellCheck={false}
        placeholder='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">…</svg>'
        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs"
      />
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <span className="font-semibold text-slate-600">Preview:</span>
        {clean ? (
          <>
            <span className="kf-svg-icon inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-100 text-slate-700" dangerouslySetInnerHTML={{ __html: clean }} />
            <span className="kf-svg-icon inline-flex h-5 w-5 items-center justify-center text-slate-700" dangerouslySetInnerHTML={{ __html: clean }} />
            <span className="kf-svg-icon inline-flex h-12 w-12 items-center justify-center rounded-md bg-slate-900 text-white" dangerouslySetInnerHTML={{ __html: clean }} />
          </>
        ) : invalid ? (
          <span className="font-semibold text-rose-600">This is not a valid SVG. Paste the full &lt;svg&gt;…&lt;/svg&gt; code.</span>
        ) : (
          <span className="text-slate-400">Nothing pasted: the emoji or automatic icon is used.</span>
        )}
      </div>
    </div>
  );
}
