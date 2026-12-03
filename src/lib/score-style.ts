// Colours and wording for a 0–100 score. Class names are written out in full so Tailwind keeps them.
export interface ScoreStyle {
  label: string;
  bar: string;
  text: string;
  soft: string;
  hex: string;
}

export function scoreStyle(n: number): ScoreStyle {
  if (n >= 90) return { label: 'Excellent', bar: 'bg-emerald-500', text: 'text-emerald-700', soft: 'bg-emerald-50', hex: '#10b981' };
  if (n >= 80) return { label: 'Very good', bar: 'bg-lime-500', text: 'text-lime-700', soft: 'bg-lime-50', hex: '#84cc16' };
  if (n >= 70) return { label: 'Good', bar: 'bg-amber-500', text: 'text-amber-700', soft: 'bg-amber-50', hex: '#f59e0b' };
  return { label: 'Average', bar: 'bg-orange-500', text: 'text-orange-700', soft: 'bg-orange-50', hex: '#f97316' };
}
