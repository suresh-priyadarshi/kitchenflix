// Score name and the five scoring parameters live here: change a label, weight or description once
// and it updates on every page, the admin form and the compare table.

export const SCORE_NAME = 'KitchenFlix Score';

export type ScoreKey = 'performance' | 'build' | 'features' | 'service' | 'value';

export interface ProductScore {
  performance: number;
  build: number;
  features: number;
  service: number;
  value: number;
  totalScore: number; // weighted total out of 100
}

export interface ScoreFactor {
  key: ScoreKey;
  label: string;
  weight: number; // percent, all five add up to 100
  desc: string;
  formDefault: number;
}

export const SCORE_FACTORS: ScoreFactor[] = [
  { key: 'performance', label: 'Performance', weight: 35, desc: 'How well it does its main job: power, speed and results.', formDefault: 90 },
  { key: 'build', label: 'Build quality', weight: 20, desc: 'Body and motor quality, materials, and how long it should last.', formDefault: 88 },
  { key: 'features', label: 'Features & ease of use', weight: 15, desc: 'Useful features, controls, safety and easy cleaning.', formDefault: 88 },
  { key: 'service', label: 'Service & warranty', weight: 15, desc: 'Service network across India and the warranty terms.', formDefault: 90 },
  { key: 'value', label: 'Value for money', weight: 15, desc: 'What you get for the price against similar models.', formDefault: 90 },
];

export function calculateScore(input: Record<ScoreKey, number>): ProductScore {
  const totalScore = Math.round(SCORE_FACTORS.reduce((sum, f) => sum + (input[f.key] || 0) * (f.weight / 100), 0));
  return {
    performance: input.performance,
    build: input.build,
    features: input.features,
    service: input.service,
    value: input.value,
    totalScore,
  };
}

// Older products were saved with the previous parameter names. They are read as the closest new ones,
// and the total is recalculated with the current weights.
const OLD_KEYS: Record<ScoreKey, string> = {
  performance: 'indianCookingFit',
  build: 'spaceFit',
  features: 'powerVoltage',
  service: 'serviceWarranty',
  value: 'valueForMoney',
};

export function normalizeScore(raw: unknown): ProductScore {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const pick = (k: ScoreKey) => {
    const n = Number(r[k] ?? r[OLD_KEYS[k]] ?? 0);
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
  };
  return calculateScore({
    performance: pick('performance'),
    build: pick('build'),
    features: pick('features'),
    service: pick('service'),
    value: pick('value'),
  });
}
