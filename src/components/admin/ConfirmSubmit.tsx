'use client';

import { useEffect, useRef, useState } from 'react';

// A button that asks "Are you sure?" in a popup before submitting its form.
// Use it for every delete. Works inside a normal <form action={...}>, or with its own formAction.
export function ConfirmSubmit({
  label,
  title = 'Are you sure?',
  message,
  confirmLabel = 'Yes, delete',
  className = '',
  formAction,
  name,
  value,
}: {
  label: React.ReactNode;
  title?: string;
  message: string;
  confirmLabel?: string;
  className?: string;
  formAction?: (formData: FormData) => void | Promise<void>;
  name?: string;
  value?: string;
}) {
  const [open, setOpen] = useState(false);
  const real = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      <button ref={real} type="submit" hidden formAction={formAction} name={name} value={value} aria-hidden="true" tabIndex={-1} />

      {open && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/60 p-4" onClick={() => setOpen(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-label={title}
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-rose-100 text-lg text-rose-600">⚠️</span>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">{title}</h2>
                <p className="mt-1 text-sm text-slate-600">{message}</p>
                <p className="mt-2 text-xs font-bold text-rose-600">This cannot be undone.</p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  real.current?.click();
                }}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-500 cursor-pointer"
              >
                {confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
