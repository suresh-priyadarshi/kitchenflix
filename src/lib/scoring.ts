import type { IndianKitchenScore } from '@/db/schema';

export type { IndianKitchenScore };

export function calculateIndianKitchenScore(input: {
  indianCookingFit: number;
  spaceFit: number;
  powerVoltage: number;
  serviceWarranty: number;
  valueForMoney: number;
}): IndianKitchenScore {
  const totalScore = Math.round(
    input.indianCookingFit * 0.35 +
      input.spaceFit * 0.2 +
      input.powerVoltage * 0.2 +
      input.serviceWarranty * 0.15 +
      input.valueForMoney * 0.1
  );

  return {
    ...input,
    totalScore,
  };
}
