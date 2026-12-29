import { Product, Country, FAQItem, PricingTier, ArchitecturalFinish, WindowPreset } from '../types';
import archHeroOfficeImg from '../assets/images/arch_hero_office_glass_1798068329321.jpg';
import archLivingRoomImg from '../assets/images/arch_living_room_sheet_1798068330437.jpg';
import archFilmRollImg from '../assets/images/arch_film_roll_cut_1798068331269.jpg';
import archBathroomImg from '../assets/images/arch_bathroom_privacy_1798068330457.jpg';
import archInstallImg from '../assets/images/arch_install_squeegee_1798068331243.jpg';

export const SHIPPING_PROTECTION_PRICE = 10.0;

export const BRAND_LOGO_URL =
  'https://res.cloudinary.com/ddooxjfmq/image/upload/e_trim/v1798376698/IMG_8254_cmadet.png';
export const BRAND_LOGO_FALLBACK_URL =
  '/images/Black_Red_Modern_Automotive_Brand_Logo_1.png';

export const SOCIAL_LINKS = {
  facebook: 'https://www.facebook.com/share/1K6josd5hJ/?mibextid=wwXIfr',
  instagram: 'https://www.instagram.com/auratintglobal?bqrl=Y201YmdweTYyMDZk&utm_source=qr',
} as const;

export const SQ_FT_PER_SQ_M = 10.7639;
export const FT_PER_M = 3.28084;

export interface CheckoutCurrencyOption {
  code: string;
  label: string;
  symbol: string;
  usdRate: number;
}

export const CHECKOUT_CURRENCIES: CheckoutCurrencyOption[] = [
  { code: 'AED', label: 'AED — UAE Dirham', symbol: 'د.إ', usdRate: 3.67 },
  { code: 'ARS', label: 'ARS — Argentine Peso', symbol: 'ARS$', usdRate: 980 },
  { code: 'AUD', label: 'AUD — Australian Dollar', symbol: 'A$', usdRate: 1.51 },
  { code: 'BDT', label: 'BDT — Bangladeshi Taka', symbol: '৳', usdRate: 119.5 },
  { code: 'BHD', label: 'BHD — Bahraini Dinar', symbol: 'BD', usdRate: 0.38 },
  { code: 'BRL', label: 'BRL — Brazilian Real', symbol: 'R$', usdRate: 5.75 },
  { code: 'CAD', label: 'CAD — Canadian Dollar', symbol: 'C$', usdRate: 1.36 },
  { code: 'CHF', label: 'CHF — Swiss Franc', symbol: 'CHF ', usdRate: 0.88 },
  { code: 'CLP', label: 'CLP — Chilean Peso', symbol: 'CLP$', usdRate: 950 },
  { code: 'CNY', label: 'CNY — Chinese Yuan', symbol: '¥', usdRate: 7.25 },
  { code: 'COP', label: 'COP — Colombian Peso', symbol: 'COL$', usdRate: 4200 },
  { code: 'CZK', label: 'CZK — Czech Koruna', symbol: 'Kč', usdRate: 23.2 },
  { code: 'DKK', label: 'DKK — Danish Krone', symbol: 'kr ', usdRate: 6.88 },
  { code: 'EGP', label: 'EGP — Egyptian Pound', symbol: 'E£', usdRate: 48.5 },
  { code: 'EUR', label: 'EUR — Euro', symbol: '€', usdRate: 0.92 },
  { code: 'GBP', label: 'GBP — British Pound', symbol: '£', usdRate: 0.79 },
  { code: 'GHS', label: 'GHS — Ghanaian Cedi', symbol: 'GH₵', usdRate: 15.2 },
  { code: 'HKD', label: 'HKD — Hong Kong Dollar', symbol: 'HK$', usdRate: 7.78 },
  { code: 'HUF', label: 'HUF — Hungarian Forint', symbol: 'Ft', usdRate: 365 },
  { code: 'IDR', label: 'IDR — Indonesian Rupiah', symbol: 'Rp', usdRate: 15600 },
  { code: 'ILS', label: 'ILS — Israeli New Shekel', symbol: '₪', usdRate: 3.72 },
  { code: 'INR', label: 'INR — Indian Rupee', symbol: '₹', usdRate: 84.0 },
  { code: 'JPY', label: 'JPY — Japanese Yen', symbol: '¥', usdRate: 152 },
  { code: 'KES', label: 'KES — Kenyan Shilling', symbol: 'KSh', usdRate: 130 },
  { code: 'KRW', label: 'KRW — South Korean Won', symbol: '₩', usdRate: 1370 },
  { code: 'KWD', label: 'KWD — Kuwaiti Dinar', symbol: 'KD ', usdRate: 0.31 },
  { code: 'MAD', label: 'MAD — Moroccan Dirham', symbol: 'MAD ', usdRate: 9.85 },
  { code: 'MXN', label: 'MXN — Mexican Peso', symbol: 'MX$', usdRate: 19.9 },
  { code: 'MYR', label: 'MYR — Malaysian Ringgit', symbol: 'RM', usdRate: 4.35 },
  { code: 'NGN', label: 'NGN — Nigerian Naira', symbol: '₦', usdRate: 1550 },
  { code: 'NOK', label: 'NOK — Norwegian Krone', symbol: 'kr ', usdRate: 10.9 },
  { code: 'NZD', label: 'NZD — New Zealand Dollar', symbol: 'NZ$', usdRate: 1.66 },
  { code: 'PEN', label: 'PEN — Peruvian Sol', symbol: 'S/', usdRate: 3.75 },
  { code: 'PHP', label: 'PHP — Philippine Peso', symbol: '₱', usdRate: 57.8 },
  { code: 'PKR', label: 'PKR — Pakistani Rupee', symbol: 'Rs', usdRate: 278 },
  { code: 'PLN', label: 'PLN — Polish Zloty', symbol: 'zł', usdRate: 3.98 },
  { code: 'QAR', label: 'QAR — Qatari Riyal', symbol: 'QR ', usdRate: 3.64 },
  { code: 'RON', label: 'RON — Romanian Leu', symbol: 'lei ', usdRate: 4.58 },
  { code: 'RWF', label: 'RWF — Rwandan Franc', symbol: 'RF ', usdRate: 1350 },
  { code: 'SAR', label: 'SAR — Saudi Riyal', symbol: 'SAR ', usdRate: 3.75 },
  { code: 'SEK', label: 'SEK — Swedish Krona', symbol: 'kr ', usdRate: 10.6 },
  { code: 'SGD', label: 'SGD — Singapore Dollar', symbol: 'S$', usdRate: 1.34 },
  { code: 'THB', label: 'THB — Thai Baht', symbol: '฿', usdRate: 33.8 },
  { code: 'TRY', label: 'TRY — Turkish Lira', symbol: '₺', usdRate: 34.2 },
  { code: 'TWD', label: 'TWD — New Taiwan Dollar', symbol: 'NT$', usdRate: 32.1 },
  { code: 'TZS', label: 'TZS — Tanzanian Shilling', symbol: 'TSh', usdRate: 2650 },
  { code: 'UGX', label: 'UGX — Ugandan Shilling', symbol: 'USh', usdRate: 3680 },
  { code: 'USD', label: 'USD — US Dollar', symbol: '$', usdRate: 1 },
  { code: 'VND', label: 'VND — Vietnamese Dong', symbol: '₫', usdRate: 25100 },
  { code: 'XAF', label: 'XAF — Central African CFA Franc', symbol: 'FCFA ', usdRate: 604 },
  { code: 'XOF', label: 'XOF — West African CFA Franc', symbol: 'CFA ', usdRate: 604 },
  { code: 'ZAR', label: 'ZAR — South African Rand', symbol: 'R', usdRate: 18.4 },
  { code: 'ZMW', label: 'ZMW — Zambian Kwacha', symbol: 'ZK', usdRate: 26.5 },
];

const ZERO_DECIMAL_CURRENCIES = new Set([
  'CLP',
  'HUF',
  'IDR',
  'JPY',
  'KES',
  'KRW',
  'NGN',
  'RWF',
  'TZS',
  'UGX',
  'VND',
  'XAF',
  'XOF',
]);

export function getCheckoutCurrencyMeta(code: string): CheckoutCurrencyOption {
  return (
    CHECKOUT_CURRENCIES.find((c) => c.code === code) ||
    CHECKOUT_CURRENCIES.find((c) => c.code === 'NGN')!
  );
}

export function formatCheckoutMoney(amount: number, symbol: string, code: string): string {
  const isZeroDec = ZERO_DECIMAL_CURRENCIES.has(code);
  const formatted = amount.toLocaleString('en-US', {
    minimumFractionDigits: isZeroDec ? 0 : 2,
    maximumFractionDigits: isZeroDec ? 0 : 2,
  });
  return `${symbol}${formatted}`;
}


export const architecturalFinishes: ArchitecturalFinish[] = [
  {
    id: 'arch-pdlc-frost',
    name: 'Smart Frosted Privacy (PDLC)',
    shortLabel: 'Smart Frost',
    tagline: 'Switchable clear-to-frosted privacy sheet for offices, bathrooms & glass walls',
    pricePerSqFt: 18.5,
    compareAtPerSqFt: 34.0,
    vlt: '80% Clear / 8% Frosted',
    heatRejection: '82% IR Heat Block',
    uvBlock: '99% UV',
    privacyLevel: 'On-Demand Total Privacy',
    switchable: true,
    swatchClass: 'bg-gradient-to-br from-neutral-100 via-white to-neutral-300 border-neutral-300',
    previewTintClass: 'bg-white/85 backdrop-blur-md',
    previewClearClass: 'bg-sky-100/15'
  },
  {
    id: 'arch-solar-charcoal',
    name: 'Solar Charcoal 20% VLT',
    shortLabel: 'Solar Charcoal',
    tagline: 'Low-glare architectural heat control sheet for living rooms & sunlit workspaces',
    pricePerSqFt: 6.95,
    compareAtPerSqFt: 13.5,
    vlt: '20% VLT',
    heatRejection: '88% IR Heat Block',
    uvBlock: '99.5% UV',
    privacyLevel: 'High Daytime Shade',
    switchable: false,
    swatchClass: 'bg-gradient-to-br from-neutral-700 via-neutral-800 to-neutral-950 border-neutral-700',
    previewTintClass: 'bg-neutral-950/65'
  },
  {
    id: 'arch-silver-mirror',
    name: 'One-Way Silver Mirror',
    shortLabel: 'Silver Mirror',
    tagline: 'Reflective daytime exterior privacy sheet preserving crisp outward visibility',
    pricePerSqFt: 8.4,
    compareAtPerSqFt: 15.9,
    vlt: '15% VLT',
    heatRejection: '92% IR Heat Block',
    uvBlock: '99.5% UV',
    privacyLevel: 'One-Way Daytime Shield',
    switchable: false,
    swatchClass: 'bg-gradient-to-br from-slate-200 via-slate-400 to-slate-600 border-slate-400',
    previewTintClass: 'bg-gradient-to-br from-slate-400/55 via-slate-600/45 to-slate-800/60'
  }
];

export const windowPresets: WindowPreset[] = [
  { id: 'preset-bedroom', label: 'Bedroom Window', category: 'Home', widthFt: 3, lengthFt: 4, note: '3 × 4 ft (12 sq ft)' },
  { id: 'preset-living', label: 'Living Room Pane', category: 'Home', widthFt: 4, lengthFt: 6, note: '4 × 6 ft (24 sq ft)' },
  { id: 'preset-patio', label: 'Sliding Patio Door', category: 'Home', widthFt: 3, lengthFt: 7, note: '3 × 7 ft (21 sq ft)' },
  { id: 'preset-office', label: 'Office Glass Partition', category: 'Office', widthFt: 4, lengthFt: 8, note: '4 × 8 ft (32 sq ft)' },
  { id: 'preset-conference', label: 'Conference Wall Run', category: 'Office', widthFt: 5, lengthFt: 12, note: '5 × 12 ft (60 sq ft)' }
];

export function getSheetDiscountPercent(totalAreaSqFt: number, quantity: number): number {
  if (totalAreaSqFt >= 80 || quantity >= 4) return 25;
  if (totalAreaSqFt >= 40 || quantity === 3) return 15;
  if (totalAreaSqFt >= 20 || quantity === 2) return 10;
  return 0;
}

export function calculateSheetPricing(
  finish: ArchitecturalFinish,
  width: number,
  length: number,
  unit: 'ft' | 'm',
  quantity: number
) {
  const safeWidth = Math.max(0.1, Number.isFinite(width) ? width : 1);
  const safeLength = Math.max(0.1, Number.isFinite(length) ? length : 1);
  const widthFt = unit === 'ft' ? safeWidth : safeWidth * FT_PER_M;
  const lengthFt = unit === 'ft' ? safeLength : safeLength * FT_PER_M;
  const singleAreaSqFt = Math.max(1, widthFt * lengthFt);
  const totalAreaSqFt = singleAreaSqFt * quantity;
  const discountPercent = getSheetDiscountPercent(totalAreaSqFt, quantity);
  const rawSinglePrice = singleAreaSqFt * finish.pricePerSqFt;
  const rawComparePrice = singleAreaSqFt * finish.compareAtPerSqFt;
  const unitPrice = Math.round(rawSinglePrice * (1 - discountPercent / 100) * 100) / 100;
  const unitComparePrice = Math.round(rawComparePrice * 100) / 100;
  const totalPrice = Math.round(unitPrice * quantity * 100) / 100;
  const totalComparePrice = Math.round(unitComparePrice * quantity * 100) / 100;

  return {
    widthFt,
    lengthFt,
    singleAreaSqFt: Math.round(singleAreaSqFt * 100) / 100,
    totalAreaSqFt: Math.round(totalAreaSqFt * 100) / 100,
    singleAreaSqM: Math.round((singleAreaSqFt / SQ_FT_PER_SQ_M) * 100) / 100,
    discountPercent,
    unitPrice,
    unitComparePrice,
    totalPrice,
    totalComparePrice
  };
}

export const architecturalProductData: Product = {
  id: 'auratint-arch-sheets',
  title: 'AuraTint™ Architectural Tint Sheets',
  subtitle: 'Custom-Cut Home & Office Window Film — Sold by Length & Width',
  price: 18.5,
  compareAtPrice: 34.0,
  rating: 4.9,
  ratingCount: 128,
  buyersCount: 'Over 4,320+ Homes & Offices',
  description: 'Precision-cut window tint sheets engineered for residential and commercial glass. Enter your exact window width and length for a seamless custom fit across sliding patio doors, bathroom windows, sunlit living rooms, and office glass partitions.',
  highlights: [
    'Custom cut to your exact Width × Length in feet or meters (up to 6 ft wide × 50 ft long)',
    'Available in switchable Smart Frosted PDLC, Solar Charcoal 20%, and One-Way Silver Mirror',
    'Blocks 99%+ UV rays and up to 92% infrared solar heat to lower cooling costs',
    'Clean bubble-free peel-and-stick or wet-apply architectural adhesive rated for 10+ years'
  ],
  bonuses: [
    { title: 'Precision Edge Cutting to Your Exact Size', value: 'Included' },
    { title: 'Pro Felt Squeegee & Trimming Blade', value: '$24.00' },
    { title: 'Free Protective Rigid Roll Tube', value: '$18.00' },
    { title: 'Illustrated Home & Office Install Guide', value: '$12.00' }
  ],
  images: [
    archHeroOfficeImg,
    archLivingRoomImg,
    archFilmRollImg,
    archBathroomImg,
    archInstallImg
  ],
  faqs: [
    {
      question: 'How do I measure my windows before entering width and length?',
      answer: 'Measure the exposed glass area inside the window frame from left to right (Width) and top to bottom (Length). We recommend adding 1 inch (2.5 cm) to each measurement so you can trim cleanly flush to the gasket after applying.'
    },
    {
      question: 'What is the maximum width of a single seamless sheet?',
      answer: 'Standard architectural rolls come up to 6 ft (1.8 m) wide and 50 ft (15 m) long in a single continuous sheet. For wider glass walls, order multiple panels side by side — our laser-straight factory edges butt cleanly together.'
    },
    {
      question: 'Which finish should I choose for an office conference room vs. a living room?',
      answer: 'Choose Smart Frosted Privacy (PDLC) for conference rooms, glass offices, and bathrooms where you want instant switchable privacy with natural light. Choose Solar Charcoal 20% for living rooms and west-facing windows to cut glare and heat, or One-Way Silver Mirror for street-facing ground floors.'
    },
    {
      question: 'Is the architectural film safe for double-pane and low-E windows?',
      answer: 'Yes. All AuraTint™ architectural sheets are non-metallized ceramic or low-absorption PDLC constructions specifically formulated for insulated double-pane, tempered, and modern low-E glass without causing thermal stress.'
    },
    {
      question: 'Does the Smart Frosted PDLC option need wiring?',
      answer: 'Smart Frosted PDLC sheets ship with concealed edge busbars and a low-voltage 48V plug-in power adapter plus wireless wall switch/remote—no heavy electrical remodeling required. Solar Charcoal and Silver Mirror sheets are completely passive and require zero power.'
    }
  ],
  reviews: [
    {
      id: 'ar1',
      author: 'Hannah L.',
      rating: 5,
      date: 'November 14, 2026',
      verified: true,
      productName: 'AuraTint™ Architectural Tint Sheets · Smart Frosted Privacy',
      title: 'Transformed our studio conference room',
      content: 'Ordered two 4 × 8 ft sheets for our glass boardroom partition. The cut dimensions arrived spot-on within a millimeter, and toggling between open daylight and frosted privacy during client calls feels effortless.'
    },
    {
      id: 'ar2',
      author: 'David K.',
      rating: 5,
      date: 'October 29, 2026',
      verified: true,
      productName: 'AuraTint™ Architectural Tint Sheets · Solar Charcoal 20%',
      title: 'Huge drop in afternoon living room heat',
      content: 'Our west-facing patio sliders turned the living room into a greenhouse every afternoon. Entering the exact 3 × 7 ft size saved so much waste compared to generic rolls. Zero glare on the TV now and the garden view stays crisp.'
    },
    {
      id: 'ar3',
      author: 'Priya S.',
      rating: 5,
      date: 'October 11, 2026',
      verified: true,
      productName: 'AuraTint™ Architectural Tint Sheets · Smart Frosted Privacy',
      title: 'Total bathroom privacy without losing daylight',
      content: 'We replaced heavy blinds on a large frameless bathroom window with a custom 4 × 6 ft frosted PDLC sheet. It lets in soft spa-like daylight all day and gives complete privacy.'
    },
    {
      id: 'ar4',
      author: 'Marcus R.',
      rating: 5,
      date: 'September 28, 2026',
      verified: true,
      productName: 'AuraTint™ Architectural Tint Sheets · One-Way Silver Mirror',
      title: 'Clean daytime privacy for street-level office',
      content: 'People walking past our front office windows can no longer see our monitors, while inside it looks bright and open. Shipping tube kept the 5 × 12 ft roll completely crease-free.'
    }
  ]
};

export const pricingTiers: PricingTier[] = [
  {
    id: 'tier-1',
    quantity: 1,
    title: '1x AuraTint™ Kit',
    subtitle: 'Standard 2-Window Setup',
    discountPercent: 0,
    badge: 'STARTER',
    savingsText: 'Save 55%'
  },
  {
    id: 'tier-2',
    quantity: 2,
    title: '2x AuraTint™ Kits',
    subtitle: 'Front & Rear Windows',
    discountPercent: 15,
    isPopular: true,
    badge: 'MOST POPULAR • SAVE EXTRA 15%',
    savingsText: 'Save 62% Total'
  },
  {
    id: 'tier-3',
    quantity: 3,
    title: '3x AuraTint™ Kits',
    subtitle: 'Full Vehicle Kit (Sides + Rear)',
    discountPercent: 25,
    badge: 'BEST VALUE • SAVE EXTRA 25%',
    savingsText: 'Save 66% Total'
  },
  {
    id: 'tier-4',
    quantity: 4,
    title: '4x AuraTint™ Kits',
    subtitle: '2 Complete Vehicles or Fleet Setup',
    discountPercent: 35,
    badge: 'MAX SAVINGS • SAVE EXTRA 35%',
    savingsText: 'Save 71% Total'
  }
];

export function getTierForQuantity(quantity: number): PricingTier {
  if (quantity >= 4) return pricingTiers[3];
  if (quantity === 3) return pricingTiers[2];
  if (quantity === 2) return pricingTiers[1];
  return pricingTiers[0];
}

export function getTieredUnitPrice(basePrice: number, quantity: number): number {
  const tier = getTierForQuantity(quantity);
  const discounted = basePrice * (1 - tier.discountPercent / 100);
  return Math.round(discounted * 100) / 100;
}

export const productData: Product = {
  id: 'smarttint-pro',
  title: 'AuraTint™ - Smart Window Tint',
  subtitle: 'Instant Privacy and Climate Control',
  price: 89.95,
  compareAtPrice: 200.00,
  rating: 4.7,
  ratingCount: 50,
  buyersCount: 'Over 10,965+ Buyers',
  description: "Instantly transform your vehicle's windows from clear to dark with a simple remote control. Enjoy on-demand privacy, heat reduction, and UV protection for a cooler, more comfortable drive.",
  highlights: [
    "Quick switch from clear to dark at the press of a remote",
    "Reduces heat, glare, and blocks UV rays effectively",
    "Easy peel, position, connect installation—no tools needed",
    "Sleek, modern look enhances your vehicle's style and privacy"
  ],
  bonuses: [
    { title: "FREE INSTALLATION WIRES", value: "$15.99" },
    { title: "FREE INSTALLATION SUPPORT", value: "$19.99" },
    { title: "FREE NEW SMART REMOTE INCLUDED", value: "$29.99" },
    { title: "FREE WINDOW TINT SCRAPER", value: "$39.99" },
    { title: "FREE LIFETIME REPLACEMENT", value: "$99.55" }
  ],
  images: [
    "/images/hf_20260920_001849_b6aedf28-301c-41f6-90f6-3d82c301365a.png",
    "/images/hf_20260920_001905_4fd17a5f-3764-4746-8bcb-19664b7eafa6.png",
    "/images/IMG-0115.jpg",
    "/images/IMG-0113.webp",
    "/images/IMG-0110.webp",
    "/images/IMG-0111.webp",
    "/images/IMG-0112.webp"
  ],
  faqs: [
    {
      question: "How does this tint switch from clear to dark instantly?",
      answer: "Powered by advanced PDLC technology, a remote control activates the film to instantly toggle your windows from clear to dark, giving you full privacy and control at the push of a button—no delays or permanent film needed."
    },
    {
      question: "Is it easy to install, and does it require special tools?",
      answer: "Yes! The installation is straightforward—simply peel, position, connect to your vehicle’s 12V system, and enjoy. No special tools or professional help are usually needed, making it a quick upgrade for your vehicle. You can also take it to your local mechanic shop, and they'll install for at fair prices as the process is very simple."
    },
    {
      question: "Can this smart tint help reduce heat and glare while driving?",
      answer: "Absolutely. The tint effectively blocks UV rays and infrared heat, reducing cabin temperature and glare. This means a cooler, more comfortable drive even on the sunniest days."
    },
    {
      question: "Will this tint last and stay reliable over time?",
      answer: "Yes. Made from durable PDLC film, it resists bubbling, peeling, and fading. It’s designed for long-lasting performance, giving you consistent control and protection for years to come."
    }
  ],
  reviews: [
    {
      id: 'r1',
      author: 'Rowan B.',
      rating: 5,
      date: 'August 26, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "Overall I am extremely happy with the smart tint!!! The installation was surprisingly simple and much easier than expected, even for someone like me who isn't a car guy at all. With a little patience, it went on smoothly and looks completely professional. Being able to control the shade effortlessly at the push of a button is amazing, and I couldn't be happier with the results!"
    },
    {
      id: 'r2',
      author: 'Peyton Q.',
      rating: 5,
      date: 'September 16, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "Man, I was actually planning to install this smart tint myself over the weekend since the instructions and setup looked surprisingly simple and way easier than expected—even for a non-car guy like me. But between work and everything else, I just didn't have the spare time to mess with it. I ended up taking it down to my local mechanic shop, and they put it on for a super reasonable, cheap price. Even the guys at the shop were impressed with how clean the film quality is and how smoothly the remote shade control works."
    },
    {
      id: 'r3',
      author: 'Alex P.',
      rating: 5,
      date: 'August 14, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "Worth it!! Wow, saved a fortune compared to a professional shop quote, and the ability to control the tint on the fly of a button is crazyy. I definitely recommend getting one pcs first if you're doing it yourself and see if you like it on your car as they offer easy refunds. Once I figured out the wiring and the installation technique by the 2nd window, everything clicked and i bought the remaining 2 pcs for my rear windows. There's no program needed and it's super easy to install with the installation support provided. Would definitely buy it again!!"
    },
    {
      id: 'r4',
      author: 'Finley M.',
      rating: 5,
      date: 'September 3, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "i wish i knew about this sooner, we hate getting tickets man."
    },
    {
      id: 'r5',
      author: 'Devin M.',
      rating: 5,
      date: 'September 2, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "Incredible customer service! If it wasn’t for them responding super quickly and helping me get everything sorted out, my experience would have been different, but their support is truly on par with how customer service used to be. I hit a small snag with the smart tint fitment due to having an imported vehicle while installing it late at night, and I still had a helpful response waiting in my inbox before work even started the next morning."
    },
    {
      id: 'r6',
      author: 'Blair K.',
      rating: 5,
      date: 'September 1, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "I actually got it and dropped it off at my local mechanic shop, and they threw it on for a really cheap, reasonable price."
    },
    {
      id: 'r7',
      author: 'Hayden T.',
      rating: 3,
      date: 'August 31, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "A little thinner than expected, still does what its suppose to do"
    },
    {
      id: 'r8',
      author: 'Reese B.',
      rating: 5,
      date: 'August 29, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "Outstanding customer service and a top-notch window tint, we needed this!"
    },
    {
      id: 'r9',
      author: 'Emerson H.',
      rating: 4,
      date: 'August 28, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "That delivery was lightning fast, and it came packaged so securely it could survive anything. For someone who isn't usually into car mods, I was genuinely surprised by how simple and straightforward the installation turned out to be. The film smoothed down effortlessly with zero bubbles or streaks, leaving a crisp, high-end look."
    },
    {
      id: 'r10',
      author: 'Sage J.',
      rating: 5,
      date: 'August 27, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "I ordered this smart window tint to give my vehicle a sharper look and better heat rejection, and wow, does it deliver. The film itself feels premium, nice thickness, flawless color, and zero distortion once applied. Best of all, being able to control the shade at the push of a button with the remote is an absolute game changer. Even under the harsh sun, the cabin stays noticeably cooler, glare is practically gone, and the installation was surprisingly simple and much easier than expected, even for someone like me who isn't a tech guy at all."
    },
    {
      id: 'r11',
      author: 'Jamie E.',
      rating: 5,
      date: 'August 25, 2026',
      verified: true,
      productName: 'AuraTint™ - Smart Window Tint',
      content: "Once I figured out the installation and got the wiring and application right, the tint went on smoothly and has stayed up for several weeks now in perfect condition. Being able to control the shade with the remote makes it totally worth it!"
    }
  ]
};

export const homepageFaqs: FAQItem[] = [
  {
    number: 1,
    question: "How does the switching process work?",
    answer: "Simply press the remote control button to instantly toggle your windows from clear to dark or set a preferred tint level between 5% and 60% VLT. It’s fast, seamless, and gives you instant control over your environment."
  },
  {
    number: 2,
    question: "Will this tint affect my visibility or safety?",
    answer: "Not at all. The advanced technology ensures ultra-clear optics with less than 0.5% haze, providing natural visibility and safety. The film also blocks 99% of UV rays and reduces infrared heat, enhancing comfort without compromising safety."
  },
  {
    number: 3,
    question: "Is installation complicated?",
    answer: "No, installation is straightforward. The film adheres directly to the inside of your glass, integrating smoothly with your vehicle’s 12V system. Professional installation is recommended for perfect fitment and optimal performance."
  },
  {
    number: 4,
    question: "How durable and reliable is this electronic tint?",
    answer: "Built with high-quality materials and automotive-grade components, our tint is designed for long-lasting performance. The 12-month warranty covers manufacturing defects and electrical issues, giving you peace of mind."
  }
];

export const comparisonFeatures = [
  { name: "Instant Switching", auratint: true, others: false },
  { name: "Natural Clarity", auratint: true, others: false },
  { name: "Full UV Blockage", auratint: true, others: false },
  { name: "Custom Shade Range", auratint: true, others: false },
  { name: "Power-Free Off", auratint: true, others: false },
  { name: "Tool-Free Install", auratint: true, others: false },
  { name: "Remote Control Included", auratint: true, others: false }
];

export const countriesList: Country[] = [
  { name: "United States", code: "US", currency: "USD", symbol: "$", rate: 1.0 },
  { name: "Canada", code: "CA", currency: "CAD", symbol: "$", rate: 1.35 },
  { name: "United Kingdom", code: "GB", currency: "GBP", symbol: "£", rate: 0.78 },
  { name: "Australia", code: "AU", currency: "AUD", symbol: "$", rate: 1.52 },
  { name: "Austria", code: "AT", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "Belgium", code: "BE", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "Czechia", code: "CZ", currency: "CZK", symbol: "Kč", rate: 23.2 },
  { name: "Denmark", code: "DK", currency: "DKK", symbol: "kr.", rate: 6.85 },
  { name: "Finland", code: "FI", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "France", code: "FR", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "Germany", code: "DE", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "Hong Kong SAR", code: "HK", currency: "HKD", symbol: "$", rate: 7.82 },
  { name: "Ireland", code: "IE", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "Israel", code: "IL", currency: "ILS", symbol: "₪", rate: 3.75 },
  { name: "Italy", code: "IT", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "Japan", code: "JP", currency: "JPY", symbol: "¥", rate: 154.0 },
  { name: "Netherlands", code: "NL", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "New Zealand", code: "NZ", currency: "NZD", symbol: "$", rate: 1.64 },
  { name: "Norway", code: "NO", currency: "USD", symbol: "$", rate: 1.0 },
  { name: "Poland", code: "PL", currency: "PLN", symbol: "zł", rate: 3.98 },
  { name: "Portugal", code: "PT", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "Singapore", code: "SG", currency: "SGD", symbol: "$", rate: 1.34 },
  { name: "South Korea", code: "KR", currency: "KRW", symbol: "₩", rate: 1370.0 },
  { name: "Spain", code: "ES", currency: "EUR", symbol: "€", rate: 0.92 },
  { name: "Sweden", code: "SE", currency: "SEK", symbol: "kr", rate: 10.6 },
  { name: "Switzerland", code: "CH", currency: "CHF", symbol: "CHF", rate: 0.91 },
  { name: "United Arab Emirates", code: "AE", currency: "AED", symbol: "د.إ", rate: 3.67 }
];

export const policiesData = {
  refundPolicy: {
    title: "Refund policy",
    content: `Unfortunately, at this time, we are not accepting returns due to ongoing issues with receiving packages at our factory. We’re actively working on a solution and will provide an update as soon as returns are available again. Thank you for your understanding.

Damages and issues:
Please inspect your order upon reception and contact us immediately if the item is defective, damaged or if you receive the wrong item, so that we can evaluate the issue and make it right.`
  },
  termsOfService: {
    title: "Terms of service",
    content: `OVERVIEW
This website is operated by AuraTint. Throughout the site, the terms “we”, “us” and “our” refer to AuraTint. AuraTint offers this website, including all information, tools and Services available from this site to you, the user, conditioned upon your acceptance of all terms, conditions, policies and notices stated here.

By visiting our site and/ or purchasing something from us, you engage in our “Service” and agree to be bound by the following terms and conditions (“Terms of Service”, “Terms”), including those additional terms and conditions and policies referenced herein and/or available by hyperlink.

SECTION 1 - ONLINE STORE TERMS
By agreeing to these Terms of Service, you represent that you are at least the age of majority in your state or province of residence. You may not use our products for any illegal or unauthorized purpose nor may you, in the use of the Service, violate any laws in your jurisdiction.

SECTION 2 - GENERAL CONDITIONS
We reserve the right to refuse service to anyone for any reason at any time. You understand that your content (not including credit card information), may be transferred unencrypted and involve transmissions over various networks.

SECTION 3 - ACCURACY, COMPLETENESS AND TIMELINESS OF INFORMATION
We are not responsible if information made available on this site is not accurate, complete or current. The material on this site is provided for general information only.

SECTION 4 - MODIFICATIONS TO THE SERVICE AND PRICES
Prices for our products are subject to change without notice. We reserve the right at any time to modify or discontinue the Service without notice at any time.

SECTION 5 - PRODUCTS OR SERVICES
Certain products or Services may be available exclusively online through the website. These products or Services may have limited quantities and are subject to return or exchange only according to our Refund Policy.`
  },
  privacyPolicy: {
    title: "Privacy policy",
    content: `This Privacy Policy describes how AuraTint (the "Site", "we", "us", or "our") collects, uses, and discloses your personal information when you visit, use our services, or make a purchase from auratintco.com or otherwise communicate with us.

Collecting Personal Information:
When you visit the Site, we collect certain information about your device, your interaction with the Site, and information necessary to process your purchases. We may also collect additional information if you contact us for customer support.

Using Personal Information:
We use your personal information to provide our services to you, which includes: offering products for sale, processing payments, shipping and fulfillment of your order, and keeping you up to date on new products, services, and offers.

Sharing Personal Information:
We share your Personal Information with service providers to help us provide our services and fulfill our contracts with you, as described above. For example, we use Shopify to power our online store.

Cookies & Analytics:
A cookie is a small amount of information that’s downloaded to your computer or device when you visit our Site. We use a number of different cookies, including functional, performance, advertising, and social media or content cookies to optimize your experience.

Your Rights:
If you are a resident of the EEA or California, you have the right to access the Personal Information we hold about you, to port it to a new service, and to ask that your Personal Information be corrected, updated, or erased.`
  },
  contactInformation: {
    title: "Contact information",
    content: `Customer Support:
Email: support@auratintco.com
Hours: Monday – Friday, 9:00 AM – 6:00 PM EST

Contact us via our contact form on the Contact Us page for immediate support and order inquiries.`
  }
};
