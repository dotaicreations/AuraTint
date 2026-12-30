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

export type PaymentOrderStatus = 'pending' | 'successful' | 'failed' | 'cancelled';

export interface PublicOrderSummary {
  txRef: string;
  amount: number;
  currency: string;
  status: PaymentOrderStatus;
  flwTransactionId?: string;
  shippingProtection: boolean;
  customerName: string;
  customerEmail: string;
  itemCount: number;
  items: Array<{
    title: string;
    variantTitle: string;
    quantity: number;
  }>;
  createdAt: string;
  updatedAt: string;
  verifiedAt?: string;
  mismatchWarning?: string;
}

export interface FlutterwaveConfigStatus {
  configured: boolean;
  authMode?: 'v4-oauth2';
  webhookSignatureMode?: 'v4-hmac';
  webhookUrl?: string;
  apiBaseUrl?: string;
  env: 'sandbox' | 'live';
  encryptionConfigured: boolean;
  webhookConfigured: boolean;
  inlineConfigured?: boolean;
  publicKey?: string | null;
  missingKeys: string[];
  supportedCurrencies: string[];
}

export interface BankTransferInstructions {
  bankName?: string;
  accountNumber?: string;
  accountName?: string;
  amount?: number;
  currency?: string;
  reference: string;
  expiresAt?: string;
  note?: string;
}

export interface FlutterwaveInitResponse {
  tx_ref: string;
  status: PaymentOrderStatus;
  redirectUrl: string | null;
  flwChargeId?: string;
  amount: number;
  currency: string;
  returnUrl: string;
  publicKey?: string | null;
  inlineConfigured?: boolean;
  transferDetails?: BankTransferInstructions | null;
  order: PublicOrderSummary;
}

export interface FlutterwaveVerifyResponse {
  status: PaymentOrderStatus;
  tx_ref?: string;
  transaction_id?: string;
  amount?: number;
  currency?: string;
  paymentType?: string;
  mismatchWarning?: string;
  order: PublicOrderSummary | null;
}

export interface TrackingMilestone {
  id: string;
  title: string;
  description: string;
  location: string;
  timestamp?: string;
  state: 'completed' | 'current' | 'upcoming' | 'inactive';
}

export interface ShippingEstimate {
  zoneLabel: string;
  serviceLevel: string;
  minBusinessDays: number;
  maxBusinessDays: number;
  estimatedDeliveryStart: string;
  estimatedDeliveryEnd: string;
  estimatedWindowText: string;
}

export interface OrderTrackingResponse {
  txRef: string;
  status: PaymentOrderStatus;
  destination: {
    city?: string;
    country: string;
  };
  itemCount: number;
  items: Array<{
    title: string;
    variantTitle: string;
    quantity: number;
  }>;
  shippingProtection: boolean;
  createdAt: string;
  verifiedAt?: string;
  shipping: ShippingEstimate;
  timeline: TrackingMilestone[];
}

export type PageRoute = 
  | '/'
  | '/products/smarttint-pro-instant-privacy-climate-control'
  | '/products/architectural-window-tint-sheets'
  | '/pages/contact'
  | '/track'
  | '/cart'
  | '/checkout'
  | '/admin'
  | '/policies/refund-policy'
  | '/policies/privacy-policy'
  | '/policies/terms-of-service'
  | '/policies/contact-information';

