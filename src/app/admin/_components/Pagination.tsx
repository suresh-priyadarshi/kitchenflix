import Link from 'next/link';

export function Pagination({
  page,
  pages,
  total,
  size,
  basePath,
  params = {},
}: {
  page: number;
  pages: number;
  total: number;
  size: number;
  basePath: string;
  params?: Record<string, string | undefined>;
}) {
  if (total === 0) return null;
  const from = (page - 1) * size + 1;
  const to = Math.min(total, page * size);

  const href = (p: number) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) q.set(k, v);
    });
    if (p > 1) q.set('page', String(p));
    const s = q.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  // 1 … 4 5 6 … 20
  const nums: (number | '…')[] = [];
  for (let p = 1; p <= pages; p++) {
    if (p === 1 || p === pages || Math.abs(p - page) <= 1) nums.push(p);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }

  const btn = 'grid h-9 min-w-9 place-items-center rounded-lg border px-2.5 text-sm font-semibold';
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <p className="text-xs text-slate-500">
        Showing <b className="text-slate-800">{from}–{to}</b> of {total}
      </p>
      {pages > 1 && (
        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Pagination">
          {page > 1 ? (
            <Link href={href(page - 1)} className={`${btn} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}>← Prev</Link>
          ) : (
            <span className={`${btn} border-slate-200 text-slate-300`}>← Prev</span>
          )}
          {nums.map((n, i) =>
            n === '…' ? (
              <span key={`d${i}`} className="px-1 text-slate-400">…</span>
            ) : (
              <Link
                key={n}
                href={href(n)}
                aria-current={n === page ? 'page' : undefined}
                className={`${btn} ${n === page ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'}`}
              >
                {n}
              </Link>
            )
          )}
          {page < pages ? (
            <Link href={href(page + 1)} className={`${btn} border-slate-300 bg-white text-slate-700 hover:bg-slate-50`}>Next →</Link>
          ) : (
            <span className={`${btn} border-slate-200 text-slate-300`}>Next →</span>
          )}
        </nav>
      )}
    </div>
  );
}
