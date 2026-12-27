export interface Product {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  compareAtPrice: number;
  rating: number;
  ratingCount: number;
  buyersCount: string;
  description: string;
  highlights: string[];
  bonuses: Array<{
    title: string;
    value: string;
  }>;
  images: string[];
  faqs: Array<{
    question: string;
    answer: string;
  }>;
  reviews: Review[];
}

export interface ArchitecturalFinish {
  id: string;
  name: string;
  shortLabel: string;
  tagline: string;
  pricePerSqFt: number;
  compareAtPerSqFt: number;
  vlt: string;
  heatRejection: string;
  uvBlock: string;
  privacyLevel: string;
  switchable?: boolean;
  swatchClass: string;
  previewTintClass: string;
  previewClearClass?: string;
}

export interface WindowPreset {
  id: string;
  label: string;
  category: 'Home' | 'Office';
  widthFt: number;
  lengthFt: number;
  note: string;
}

export interface CartItem {
  id: string;
  productId: string;
  title: string;
  variantTitle: string;
  price: number;
  originalPrice: number;
  quantity: number;
  image: string;
  tierDiscountPercent?: number;
  customSheet?: {
    finishId: string;
    finishName: string;
    width: number;
    length: number;
    unit: 'ft' | 'm';
    areaSqFt: number;
    unitBasePrice: number;
    unitComparePrice: number;
  };
}

export interface PricingTier {
  id: string;
  quantity: number;
  title: string;
  subtitle: string;
  discountPercent: number;
  isPopular?: boolean;
  badge?: string;
  savingsText?: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  verified: boolean;
  productName: string;
  title?: string;
  content: string;
}

export interface Country {
  name: string;
  code: string;
  currency: string;
  symbol: string;
  rate: number;
}

export interface FAQItem {
  number: number;
  question: string;
  answer: string;
}

export type PageRoute = 
  | '/'
  | '/products/smarttint-pro-instant-privacy-climate-control'
  | '/products/architectural-window-tint-sheets'
  | '/pages/contact'
  | '/cart'
  | '/policies/refund-policy'
  | '/policies/privacy-policy'
  | '/policies/terms-of-service'
  | '/policies/contact-information';
