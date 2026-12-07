'use client';

import { useRef } from 'react';

// "Select all" checkbox for a list: ticks / unticks every checkbox named "ids" in the same form.
export function SelectAll() {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label="Select all"
      className="h-4 w-4 accent-amber-500"
      onChange={(e) => {
        const form = ref.current?.closest('form');
        form?.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((c) => {
          c.checked = e.target.checked;
        });
      }}
    />
  );
}
