import type { IndianKitchenScore } from '@/db/schema';
import { calculateIndianKitchenScore } from './scoring';

export interface SeedProduct {
  slug: string;
  categorySlug: string;
  categoryName: string;
  brand: string;
  title: string;
  asin: string | null;
  isEditorPick: boolean;
  amazonRating: string;
  amazonReviewCount: number;
  currentPrice: number;
  previousPrice: number;
  mrp: number;
  lowestInDays: number;
  affiliateUrl: string;
  specs: Record<string, string>;
  score: IndianKitchenScore;
  pros: string[];
  cons: string[];
  verdict: string;
}

export const INITIAL_CATEGORIES = [
  { slug: 'air-fryers', name: 'Air Fryers', groupName: 'Cooking', startingPrice: 2490 },
  { slug: 'mixer-grinders', name: 'Mixer Grinders', groupName: 'Kitchen', startingPrice: 1399 },
  { slug: 'water-purifiers', name: 'Water Purifiers', groupName: 'Kitchen', startingPrice: 4250 },
  { slug: 'washing-machines', name: 'Washing Machines', groupName: 'Home', startingPrice: 7499 },
  { slug: 'chimneys', name: 'Chimneys', groupName: 'Kitchen', startingPrice: 5249 },
  { slug: 'refrigerators', name: 'Refrigerators', groupName: 'Kitchen', startingPrice: 16790 },
  { slug: 'geysers', name: 'Geysers', groupName: 'Home', startingPrice: 2941 },
  { slug: 'robot-vacuums', name: 'Robot Vacuums', groupName: 'Home', startingPrice: 14099 },
  { slug: 'induction-cooktops', name: 'Induction Cooktops', groupName: 'Cooking', startingPrice: 1790 },
];

export const INITIAL_PRODUCTS: SeedProduct[] = [
  {
    slug: 'philips-na120-00-air-fryer',
    categorySlug: 'air-fryers',
    categoryName: 'Air Fryers',
    brand: 'Philips',
    title: 'Philips NA120/00 4.2L Rapid Air Fryer (1500W)',
    asin: 'B0D14N2123',
    isEditorPick: true,
    amazonRating: '4.4',
    amazonReviewCount: 3420,
    currentPrice: 4529,
    previousPrice: 4999,
    mrp: 5995,
    lowestInDays: 45,
    affiliateUrl: 'https://www.amazon.in/dp/B0D14N2123?tag=kitchenflix-21',
    specs: { Capacity: '4.2 Litres', Wattage: '1500W', Control: 'Analog Dial', Warranty: '2 Years' },
    score: calculateIndianKitchenScore({
      indianCookingFit: 92,
      spaceFit: 88,
      powerVoltage: 90,
      serviceWarranty: 94,
      valueForMoney: 91,
    }),
    pros: ['Fits 4-5 samosas or 500g paneer tikka in one batch', 'Pan-India Philips service centers'],
    cons: ['Manual timer dial lacks digital presets'],
    verdict: 'Best all-round air fryer for Indian families of 3–4 looking for reliability.',
  },
  {
    slug: 'sujata-dynamix-900w-mixer-grinder',
    categorySlug: 'mixer-grinders',
    categoryName: 'Mixer Grinders',
    brand: 'Sujata',
    title: 'Sujata Dynamix 900W Mixer Grinder (3 Stainless Steel Jars)',
    asin: 'B008P7I24C',
    isEditorPick: true,
    amazonRating: '4.5',
    amazonReviewCount: 28900,
    currentPrice: 7090,
    previousPrice: 7490,
    mrp: 8950,
    lowestInDays: 60,
    affiliateUrl: 'https://www.amazon.in/dp/B008P7I24C?tag=kitchenflix-21',
    specs: { Motor: '900W Double Ball Bearing', RPM: '22,000 RPM', Runtime: '90 Mins Continuous', Jars: '3 SS Jars' },
    score: calculateIndianKitchenScore({
      indianCookingFit: 98,
      spaceFit: 84,
      powerVoltage: 96,
      serviceWarranty: 88,
      valueForMoney: 90,
    }),
    pros: ['90-minute continuous runtime handles idli/dosa batter effortlessly', '900W motor crushes turmeric'],
    cons: ['Loud operation at 22,000 RPM'],
    verdict: 'Unmatched heavy-duty workhorse for wet batter grinding and tough Indian spices.',
  },
  {
    slug: 'havells-prisma-750w-mixer-grinder',
    categorySlug: 'mixer-grinders',
    categoryName: 'Mixer Grinders',
    brand: 'Havells',
    title: 'Havells Prisma 750W Mixer Grinder (3 Jars)',
    asin: 'B07V4K892X',
    isEditorPick: false,
    amazonRating: '4.2',
    amazonReviewCount: 5120,
    currentPrice: 2490,
    previousPrice: 3390,
    mrp: 4995,
    lowestInDays: 58,
    affiliateUrl: 'https://www.amazon.in/dp/B07V4K892X?tag=kitchenflix-21',
    specs: { Motor: '750W Copper', RPM: '21,000 RPM', Runtime: '30 Mins', Jars: '3 SS Jars' },
    score: calculateIndianKitchenScore({
      indianCookingFit: 85,
      spaceFit: 90,
      powerVoltage: 84,
      serviceWarranty: 89,
      valueForMoney: 95,
    }),
    pros: ['27% price drop this week', '5-year motor warranty'],
    cons: ['Not built for daily heavy idli batter batches'],
    verdict: 'Top budget pick under ₹2,500 for everyday chutney and masala grinding.',
  },
  {
    slug: 'kent-grand-ro-water-purifier',
    categorySlug: 'water-purifiers',
    categoryName: 'Water Purifiers',
    brand: 'KENT',
    title: 'KENT Grand RO+UF+TDS Control+UV LED Tank 8L Water Purifier',
    asin: 'B07195289M',
    isEditorPick: true,
    amazonRating: '4.3',
    amazonReviewCount: 19400,
    currentPrice: 11899,
    previousPrice: 13499,
    mrp: 19500,
    lowestInDays: 92,
    affiliateUrl: 'https://www.amazon.in/dp/B07195289M?tag=kitchenflix-21',
    specs: { Purification: 'RO + UV + UF + TDS', Tank: '8 Litres', MaxTDS: 'Up to 2000 ppm', Power: '60W' },
    score: calculateIndianKitchenScore({
      indianCookingFit: 93,
      spaceFit: 86,
      powerVoltage: 89,
      serviceWarranty: 91,
      valueForMoney: 88,
    }),
    pros: ['Handles borewell & tanker water up to 2000 TDS', 'Spare filters available in every Indian city'],
    cons: ['Annual AMC filter replacement costs ~₹3,500'],
    verdict: 'Dependable RO purifier for high-TDS municipal and borewell water across India.',
  },
];
