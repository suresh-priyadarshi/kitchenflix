'use client';

import { useEffect, useRef } from 'react';

// Put inside a <form>. If something was changed and the page is left without saving, the browser asks first.
export function FormGuard() {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const form = marker.current?.closest('form');
    if (!form) return;
    let dirty = false;
    const mark = () => {
      dirty = true;
    };
    const clear = () => {
      dirty = false;
    };
    const warn = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    form.addEventListener('input', mark);
    form.addEventListener('change', mark);
    form.addEventListener('submit', clear);
    window.addEventListener('beforeunload', warn);
    return () => {
      form.removeEventListener('input', mark);
      form.removeEventListener('change', mark);
      form.removeEventListener('submit', clear);
      window.removeEventListener('beforeunload', warn);
    };
  }, []);

  return <span ref={marker} hidden />;
}
