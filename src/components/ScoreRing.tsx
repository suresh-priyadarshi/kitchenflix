import { scoreStyle } from '@/lib/score-style';

export function ScoreRing({ score, size = 150 }: { score: number; size?: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const dash = (Math.max(0, Math.min(100, score)) / 100) * c;
  const st = scoreStyle(score);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`Score ${score} out of 100`}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="60" cy="60" r={r} fill="none" stroke={st.hex} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`} transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-black leading-none text-slate-900">{score}</span>
        <span className="mt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">out of 100</span>
      </div>
    </div>
  );
}
