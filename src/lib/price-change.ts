// Price movement against about a week ago. Down = good for the buyer (green), up = red.
export interface PriceChange {
  dir: 'down' | 'up';
  pct: number;
  amount: number;
  ref: number;
}

export function priceChange(p: { currentPrice: number; previousPrice: number; weekAgoPrice?: number }): PriceChange | null {
  const ref = p.weekAgoPrice || p.previousPrice;
  if (!ref || ref === p.currentPrice) return null;
  const diff = p.currentPrice - ref;
  const pct = Math.round((Math.abs(diff) / ref) * 100);
  if (pct < 1) return null;
  return { dir: diff < 0 ? 'down' : 'up', pct, amount: Math.abs(diff), ref };
}
