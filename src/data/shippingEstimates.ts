export interface RegionalDeliveryRate {
  region: string;
  examples: string;
  serviceTier: string;
  timeframe: string;
}

/**
 * Estimated delivery timeframes by destination region.
 * Matches server-side estimator ranges in server/shipping.ts.
 */
export const REGIONAL_DELIVERY_TIMEFRAMES: RegionalDeliveryRate[] = [
  {
    region: 'US West Coast & Pacific Northwest',
    examples: 'California, Washington, Oregon, Nevada, Arizona, Utah, Idaho, Colorado',
    serviceTier: 'Express Domestic',
    timeframe: '1–3 business days',
  },
  {
    region: 'Rest of United States & Canada',
    examples: 'Texas, New York, Florida, Illinois, Georgia, Ontario, British Columbia',
    serviceTier: 'Tracked Priority',
    timeframe: '2–5 business days',
  },
  {
    region: 'Europe, UK & Mexico',
    examples: 'UK, Germany, France, Netherlands, Spain, Italy, Ireland, Mexico',
    serviceTier: 'Tracked Air Express',
    timeframe: '4–7 business days',
  },
  {
    region: 'Asia-Pacific & Oceania',
    examples: 'Japan, South Korea, Singapore, Australia, New Zealand, Malaysia, Thailand',
    serviceTier: 'Tracked Air Express',
    timeframe: '5–8 business days',
  },
  {
    region: 'Middle East, Africa, South Asia & Latin America',
    examples: 'Nigeria, Ghana, Kenya, South Africa, UAE, India, Brazil, Colombia, Chile',
    serviceTier: 'Worldwide Express',
    timeframe: '6–10 business days',
  },
];
