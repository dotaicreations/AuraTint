import type { OrderRecord } from './flutterwave.ts';

export interface TrackingMilestone {
  id: string;
  title: string;
  description: string;
  location: string;
  timestamp?: string;
  state: 'completed' | 'current' | 'upcoming' | 'inactive';
}

export interface ShippingZoneInfo {
  zoneLabel: string;
  serviceLevel: string;
  minBusinessDays: number;
  maxBusinessDays: number;
}

const ZONE_US_WEST: ShippingZoneInfo = {
  zoneLabel: 'US West Coast & Pacific Northwest',
  serviceLevel: 'Express Domestic Shipping',
  minBusinessDays: 1,
  maxBusinessDays: 3,
};

const ZONE_NORTH_AMERICA: ShippingZoneInfo = {
  zoneLabel: 'United States & Canada',
  serviceLevel: 'Tracked Priority Shipping',
  minBusinessDays: 2,
  maxBusinessDays: 5,
};

const ZONE_EUROPE_MEXICO: ShippingZoneInfo = {
  zoneLabel: 'Europe, UK & Mexico',
  serviceLevel: 'Tracked Air Express',
  minBusinessDays: 4,
  maxBusinessDays: 7,
};

const ZONE_ASIA_OCEANIA: ShippingZoneInfo = {
  zoneLabel: 'Asia-Pacific & Oceania',
  serviceLevel: 'Tracked Air Express',
  minBusinessDays: 5,
  maxBusinessDays: 8,
};

const ZONE_LONG_HAUL_GLOBAL: ShippingZoneInfo = {
  zoneLabel: 'Middle East, Africa, South Asia & Latin America',
  serviceLevel: 'Tracked Worldwide Express',
  minBusinessDays: 6,
  maxBusinessDays: 10,
};

const US_WEST_STATES = [
  'portland',
  'oregon',
  'seattle',
  'washington',
  'spokane',
  'tacoma',
  'eugene',
  'salem',
  'bend',
  'california',
  'los angeles',
  'san francisco',
  'san diego',
  'sacramento',
  'san jose',
  'oakland',
  'idaho',
  'boise',
  'nevada',
  'las vegas',
  'reno',
  'arizona',
  'phoenix',
  'tucson',
  'utah',
  'salt lake',
  'montana',
  'colorado',
  'denver',
  'alaska',
  'hawaii',
];

const US_COUNTRY_NAMES = new Set([
  'united states',
  'usa',
  'us',
  'united states of america',
  'u.s.',
  'u.s.a.',
]);

const CANADA_NAMES = new Set(['canada']);

const EUROPE_AND_MEXICO_COUNTRIES = new Set([
  'united kingdom',
  'uk',
  'great britain',
  'england',
  'scotland',
  'wales',
  'ireland',
  'germany',
  'france',
  'netherlands',
  'belgium',
  'switzerland',
  'austria',
  'italy',
  'spain',
  'portugal',
  'sweden',
  'norway',
  'denmark',
  'finland',
  'poland',
  'czech republic',
  'czechia',
  'hungary',
  'romania',
  'greece',
  'ukraine',
  'mexico',
  'iceland',
  'luxembourg',
  'croatia',
  'slovenia',
  'slovakia',
  'bulgaria',
]);

const ASIA_OCEANIA_COUNTRIES = new Set([
  'japan',
  'south korea',
  'korea',
  'china',
  'hong kong',
  'taiwan',
  'macau',
  'singapore',
  'malaysia',
  'thailand',
  'vietnam',
  'philippines',
  'indonesia',
  'australia',
  'new zealand',
]);

const LONG_HAUL_COUNTRIES = new Set([
  'nigeria',
  'south africa',
  'ghana',
  'kenya',
  'egypt',
  'morocco',
  'tanzania',
  'uganda',
  'rwanda',
  'cameroon',
  'senegal',
  'ivory coast',
  "cote d'ivoire",
  'ethiopia',
  'algeria',
  'tunisia',
  'zambia',
  'zimbabwe',
  'botswana',
  'namibia',
  'united arab emirates',
  'uae',
  'dubai',
  'saudi arabia',
  'qatar',
  'bahrain',
  'kuwait',
  'oman',
  'israel',
  'jordan',
  'turkey',
  'india',
  'pakistan',
  'bangladesh',
  'sri lanka',
  'brazil',
  'argentina',
  'colombia',
  'chile',
  'peru',
  'ecuador',
  'uruguay',
  'paraguay',
  'costa rica',
  'panama',
  'dominican republic',
  'jamaica',
  'trinidad and tobago',
]);

export function resolveShippingZone(countryRaw?: string, cityRaw?: string): ShippingZoneInfo {
  const country = (countryRaw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const city = (cityRaw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  const combined = `${city} ${country}`.trim();

  if (!country && !city) return ZONE_LONG_HAUL_GLOBAL;

  const isUS =
    US_COUNTRY_NAMES.has(country) ||
    country.includes('united states') ||
    country === 'us' ||
    country === 'usa';

  if (isUS) {
    if (US_WEST_STATES.some((place) => combined.includes(place))) {
      return ZONE_US_WEST;
    }
    return ZONE_NORTH_AMERICA;
  }

  if (CANADA_NAMES.has(country) || country.includes('canada')) {
    return ZONE_NORTH_AMERICA;
  }

  if (EUROPE_AND_MEXICO_COUNTRIES.has(country)) return ZONE_EUROPE_MEXICO;
  if (ASIA_OCEANIA_COUNTRIES.has(country)) return ZONE_ASIA_OCEANIA;
  if (LONG_HAUL_COUNTRIES.has(country)) return ZONE_LONG_HAUL_GLOBAL;

  for (const name of EUROPE_AND_MEXICO_COUNTRIES) {
    if (name.length > 2 && combined.includes(name)) return ZONE_EUROPE_MEXICO;
  }
  for (const name of ASIA_OCEANIA_COUNTRIES) {
    if (combined.includes(name)) return ZONE_ASIA_OCEANIA;
  }
  for (const name of LONG_HAUL_COUNTRIES) {
    if (combined.includes(name)) return ZONE_LONG_HAUL_GLOBAL;
  }

  return ZONE_LONG_HAUL_GLOBAL;
}

export function addBusinessDays(start: Date, businessDays: number): Date {
  const result = new Date(start.getTime());
  let remaining = Math.max(0, Math.round(businessDays));
  while (remaining > 0) {
    result.setUTCDate(result.getUTCDate() + 1);
    const day = result.getUTCDay();
    if (day !== 0 && day !== 6) {
      remaining -= 1;
    }
  }
  return result;
}

function formatDateLabel(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatWindowText(minDays: number, maxDays: number, startDate: Date, endDate: Date): string {
  return `${minDays}–${maxDays} business days (${formatDateLabel(startDate)} – ${formatDateLabel(endDate)})`;
}

/**
 * Builds a privacy-safe public tracking view for an order.
 * Never exposes full street address, email, phone, full customer name, or any payment credentials.
 */
export function buildPublicTrackingPayload(order: OrderRecord) {
  const country = order.customer.country?.trim() || 'International Destination';
  const city = order.customer.city?.trim() || undefined;
  const destinationLabel = city ? `${city}, ${country}` : country;

  const zone = resolveShippingZone(country, city);
  const anchorIso = order.verifiedAt || order.createdAt;
  const anchorDate = new Date(anchorIso);
  const safeAnchor = Number.isNaN(anchorDate.getTime()) ? new Date() : anchorDate;

  const estStart = addBusinessDays(safeAnchor, zone.minBusinessDays);
  const estEnd = addBusinessDays(safeAnchor, zone.maxBusinessDays);

  const nowMs = Date.now();
  const elapsedHours = Math.max(0, (nowMs - safeAnchor.getTime()) / (1000 * 60 * 60));
  const totalWindowHours = Math.max(24, zone.maxBusinessDays * 24);
  const progressRatio = elapsedHours / totalWindowHours;

  const isPaid = order.status === 'successful';
  const isPending = order.status === 'pending';

  const makeTs = (hoursAfter: number): string | undefined => {
    const dt = new Date(safeAnchor.getTime() + hoursAfter * 3600 * 1000);
    return dt.getTime() <= nowMs ? dt.toISOString() : undefined;
  };

  let timeline: TrackingMilestone[];

  if (isPaid) {
    const stepState = (completeAt: number, currentAt: number): TrackingMilestone['state'] => {
      if (progressRatio >= completeAt) return 'completed';
      if (progressRatio >= currentAt) return 'current';
      return 'upcoming';
    };

    timeline = [
      {
        id: 'confirmed',
        title: 'Order Confirmed & Tracking Reference Issued',
        description: 'Payment has been verified and your parcel is queued for fulfillment.',
        location: 'Order Processing',
        timestamp: safeAnchor.toISOString(),
        state: 'completed',
      },
      {
        id: 'packed',
        title: 'Quality Check & Protective Packaging',
        description: 'PDLC smart tint film, controller, and accessories inspected and sealed.',
        location: 'Fulfillment Center',
        timestamp: makeTs(6),
        state: progressRatio >= 0.12 ? 'completed' : 'current',
      },
      {
        id: 'dispatched',
        title: 'Dispatched for Delivery',
        description: `Parcel handed off for transit (${zone.serviceLevel}).`,
        location: 'In Transit',
        timestamp: makeTs(24),
        state: stepState(0.32, 0.12),
      },
      {
        id: 'in_transit',
        title: 'In Transit to Destination',
        description: `En route to ${destinationLabel} (${zone.serviceLevel}).`,
        location: `En Route → ${country}`,
        timestamp: makeTs(totalWindowHours * 0.45),
        state: stepState(0.82, 0.32),
      },
      {
        id: 'delivered',
        title: 'Out for Delivery / Delivered',
        description: `Scheduled arrival within ${zone.minBusinessDays}–${zone.maxBusinessDays} business days.`,
        location: destinationLabel,
        timestamp: progressRatio >= 1 ? makeTs(totalWindowHours) : undefined,
        state: progressRatio >= 1 ? 'completed' : progressRatio >= 0.82 ? 'current' : 'upcoming',
      },
    ];
  } else if (isPending) {
    timeline = [
      {
        id: 'confirmed',
        title: 'Order Reference Created',
        description: 'Awaiting payment confirmation before fulfillment begins.',
        location: 'Order Processing',
        timestamp: order.createdAt,
        state: 'current',
      },
      {
        id: 'packed',
        title: 'Quality Check & Protective Packaging',
        description: 'Begins immediately once payment is verified.',
        location: 'Fulfillment Center',
        state: 'upcoming',
      },
      {
        id: 'dispatched',
        title: 'Dispatched for Delivery',
        description: `${zone.serviceLevel} handoff once packed.`,
        location: 'In Transit',
        state: 'upcoming',
      },
      {
        id: 'in_transit',
        title: 'In Transit to Destination',
        description: `Estimated transit: ${zone.minBusinessDays}–${zone.maxBusinessDays} business days after verification.`,
        location: `En Route → ${country}`,
        state: 'upcoming',
      },
      {
        id: 'delivered',
        title: 'Out for Delivery / Delivered',
        description: `Final delivery to ${destinationLabel}.`,
        location: destinationLabel,
        state: 'upcoming',
      },
    ];
  } else {
    timeline = [
      {
        id: 'confirmed',
        title:
          order.status === 'cancelled'
            ? 'Order Cancelled Before Dispatch'
            : 'Payment Not Completed',
        description:
          order.status === 'cancelled'
            ? 'This order was cancelled and will not be shipped.'
            : 'Payment could not be completed. Place a new order to ship this item.',
        location: 'Order Processing',
        timestamp: order.updatedAt,
        state: 'inactive',
      },
    ];
  }

  return {
    txRef: order.txRef,
    status: order.status,
    destination: {
      city,
      country,
    },
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    items: order.items.map((it) => ({
      title: it.title,
      variantTitle: it.variantTitle,
      quantity: it.quantity,
    })),
    shippingProtection: order.shippingProtection,
    createdAt: order.createdAt,
    verifiedAt: order.verifiedAt,
    shipping: {
      ...zone,
      estimatedDeliveryStart: estStart.toISOString(),
      estimatedDeliveryEnd: estEnd.toISOString(),
      estimatedWindowText: formatWindowText(
        zone.minBusinessDays,
        zone.maxBusinessDays,
        estStart,
        estEnd
      ),
    },
    timeline,
  };
}
