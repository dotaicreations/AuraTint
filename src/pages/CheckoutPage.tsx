import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  CartItem,
  Country,
  FlutterwaveConfigStatus,
  FlutterwaveInitResponse,
  FlutterwaveVerifyResponse,
  PageRoute,
} from '../types';
import {
  CHECKOUT_CURRENCIES,
  SHIPPING_PROTECTION_PRICE,
  formatCheckoutMoney as formatMoney,
  getCheckoutCurrencyMeta as getCurrencyMeta,
  getTierForQuantity,
} from '../data/siteData';

interface CheckoutPageProps {
  cartItems: CartItem[];
  currentCountry: Country;
  shippingProtection: boolean;
  onToggleShippingProtection: (enabled: boolean) => void;
  onClearCart: () => void;
  onNavigate: (route: PageRoute) => void;
}



function isSafeHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  cartItems,
  currentCountry,
  shippingProtection,
  onToggleShippingProtection,
  onClearCart,
  onNavigate,
}) => {
  // Detect redirect return params from Flutterwave
  const returnParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    const txRef = params.get('tx_ref')?.trim() || '';
    const transactionId = params.get('transaction_id')?.trim() || '';
    const statusParam = params.get('status')?.trim().toLowerCase() || '';
    return {
      txRef,
      transactionId,
      statusParam,
      isReturn: Boolean(txRef || transactionId),
    };
  }, []);

  const [currency, setCurrency] = useState<string>(() => {
    const matched = CHECKOUT_CURRENCIES.find((c) => c.code === currentCountry.currency);
    return matched ? matched.code : 'NGN';
  });

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateRegion, setStateRegion] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [countryName, setCountryName] = useState(currentCountry.name || 'Nigeria');

  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);

  const [useCustomAmount, setUseCustomAmount] = useState(cartItems.length === 0);
  const [customAmount, setCustomAmount] = useState('');

  const [configStatus, setConfigStatus] = useState<FlutterwaveConfigStatus | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [initResult, setInitResult] = useState<FlutterwaveInitResponse | null>(null);

  const [verifyState, setVerifyState] = useState<'idle' | 'verifying' | 'done' | 'error'>('idle');
  const [verifyResult, setVerifyResult] = useState<FlutterwaveVerifyResponse | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const clearedCartRef = useRef(false);

  // Calculations
  const carKitQuantity = cartItems
    .filter((it) => !it.customSheet)
    .reduce((acc, it) => acc + it.quantity, 0);
  const activeTier = getTierForQuantity(carKitQuantity);

  const rawItemsSubtotalUsd = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountedSubtotalUsd = rawItemsSubtotalUsd * (promoApplied ? 0.9 : 1);
  const protectionUsd = shippingProtection ? SHIPPING_PROTECTION_PRICE : 0;
  const cartTotalUsd = discountedSubtotalUsd + protectionUsd;

  const selectedCurrency = getCurrencyMeta(currency);
  const calculatedAmount = useMemo(() => {
    const raw = cartTotalUsd * selectedCurrency.usdRate;
    return Math.round(raw * 100) / 100;
  }, [cartTotalUsd, selectedCurrency.usdRate]);

  const effectiveAmount = useMemo(() => {
    if (useCustomAmount) {
      const parsed = Number(customAmount);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    }
    return calculatedAmount;
  }, [useCustomAmount, customAmount, calculatedAmount]);

  // Load non-secret Flutterwave readiness status from server
  useEffect(() => {
    let cancelled = false;
    fetch('/api/payments/flutterwave/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: FlutterwaveConfigStatus | null) => {
        if (!cancelled && data) setConfigStatus(data);
      })
      .catch(() => {
        // Ignore non-fatal probe error
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Verify transaction automatically on return from Flutterwave redirect
  const runVerification = async (txRef: string, transactionId: string) => {
    setVerifyState('verifying');
    setVerifyError(null);
    try {
      const qs = new URLSearchParams();
      if (txRef) qs.set('tx_ref', txRef);
      if (transactionId) qs.set('transaction_id', transactionId);

      const res = await fetch(`/api/payments/flutterwave/verify?${qs.toString()}`);
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setVerifyState('error');
        setVerifyError(data.error || 'Could not verify payment status with Flutterwave.');
        return;
      }

      const typed = data as FlutterwaveVerifyResponse;
      setVerifyResult(typed);
      setVerifyState('done');

      if (typed.status === 'successful' && !clearedCartRef.current) {
        clearedCartRef.current = true;
        onClearCart();
      }
    } catch {
      setVerifyState('error');
      setVerifyError('Network error while checking payment status. Please try again.');
    }
  };

  useEffect(() => {
    if (returnParams.isReturn) {
      runVerification(returnParams.txRef, returnParams.transactionId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returnParams.isReturn, returnParams.txRef, returnParams.transactionId]);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoCode.trim().length > 1) {
      setPromoApplied(true);
    }
  };

  const handleInitializePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setInitResult(null);

    if (effectiveAmount <= 0) {
      setSubmitError('Please enter a valid payment amount greater than 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/payments/flutterwave/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: effectiveAmount,
          currency,
          customer: {
            name: customerName.trim(),
            email: customerEmail.trim(),
            phone: customerPhone.trim(),
            address: address.trim(),
            city: city.trim(),
            state: stateRegion.trim(),
            postalCode: postalCode.trim(),
            country: countryName.trim(),
          },
          shippingProtection,
          promoCode: promoApplied ? promoCode.trim().toUpperCase() : undefined,
          items: cartItems.map((item) => ({
            id: item.id,
            title: item.title,
            variantTitle: item.variantTitle,
            quantity: item.quantity,
            unitPriceUsd: item.price,
            customSheet: Boolean(item.customSheet),
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSubmitError(data.error || 'Unable to initialize checkout session.');
        return;
      }

      const typed = data as FlutterwaveInitResponse;
      setInitResult(typed);
    } catch {
      setSubmitError('Unable to reach the AuraTint payment server. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetToCheckout = () => {
    try {
      window.history.replaceState({}, '', '/checkout');
    } catch {
      // ignore in restricted iframes
    }
    setVerifyState('idle');
    setVerifyResult(null);
    setVerifyError(null);
    setInitResult(null);
    onNavigate('/checkout');
  };

  // ===== RETURN VERIFICATION SCREEN =====
  if (returnParams.isReturn) {
    const status = verifyResult?.status;
    const isSuccess = verifyState === 'done' && status === 'successful';
    const isPending = verifyState === 'done' && status === 'pending';
    const isCancelled = verifyState === 'done' && status === 'cancelled';
    const isFailed = verifyState === 'done' && status === 'failed';

    return (
      <div className="bg-neutral-50 min-h-[75vh] py-12 sm:py-16">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-neutral-200 rounded-xl shadow-sm p-6 sm:p-10 space-y-6">
            {verifyState === 'verifying' && (
              <div className="text-center py-8 space-y-4">
                <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mx-auto">
                  <Loader2 className="w-8 h-8 text-[#055c38] animate-spin" />
                </div>
                <h1 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-neutral-900">
                  Verifying Payment
                </h1>
                <p className="text-sm text-neutral-600 max-w-md mx-auto">
                  Confirming your transaction securely with Flutterwave. Please keep this page open for a moment.
                </p>
                {returnParams.txRef && (
                  <p className="text-xs font-mono text-neutral-500 bg-neutral-100 inline-block px-3 py-1 rounded-sm">
                    Ref: {returnParams.txRef}
                  </p>
                )}
              </div>
            )}

            {verifyState === 'error' && (
              <div className="space-y-5">
                <div className="flex items-center gap-3 text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-4">
                  <AlertCircle className="w-6 h-6 shrink-0" />
                  <div>
                    <h1 className="font-heading text-xl font-bold uppercase">
                      Verification Unavailable
                    </h1>
                    <p className="text-sm mt-1">{verifyError}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => runVerification(returnParams.txRef, returnParams.transactionId)}
                    className="px-5 py-3 bg-[#121212] text-white text-sm font-heading font-semibold uppercase tracking-wider rounded-sm hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Retry Verification</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetToCheckout}
                    className="px-5 py-3 border border-neutral-300 text-neutral-800 text-sm font-heading font-semibold uppercase tracking-wider rounded-sm hover:bg-neutral-100 cursor-pointer"
                  >
                    Back to Checkout
                  </button>
                </div>
              </div>
            )}

            {verifyState === 'done' && verifyResult && (
              <div className="space-y-6">
                <div className="text-center space-y-3">
                  <div
                    className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
                      isSuccess
                        ? 'bg-emerald-100 text-emerald-700'
                        : isPending
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {isSuccess ? (
                      <CheckCircle2 className="w-9 h-9" />
                    ) : isPending ? (
                      <Clock className="w-9 h-9" />
                    ) : (
                      <XCircle className="w-9 h-9" />
                    )}
                  </div>
                  <h1 className="font-heading text-3xl font-bold uppercase tracking-tight text-neutral-900">
                    {isSuccess
                      ? 'Payment Confirmed'
                      : isPending
                      ? 'Payment Pending'
                      : isCancelled
                      ? 'Payment Cancelled'
                      : 'Payment Not Completed'}
                  </h1>
                  <p className="text-sm text-neutral-600 max-w-md mx-auto">
                    {isSuccess
                      ? 'Thank you for choosing AuraTint. Your order has been verified and is being prepared for worldwide express shipping.'
                      : isPending
                      ? 'Your payment is still processing or awaiting review. We will automatically reconcile it as soon as Flutterwave confirms settlement.'
                      : isCancelled
                      ? 'You cancelled the payment before completion. No charge was finalized.'
                      : isFailed
                      ? 'Your payment could not be completed. You can retry with another payment method below.'
                      : 'Check the status details below.'}
                  </p>
                </div>

                {verifyResult.mismatchWarning && (
                  <div className="p-3.5 bg-amber-50 border border-amber-300 rounded-md text-xs text-amber-900 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{verifyResult.mismatchWarning}</span>
                  </div>
                )}

                <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-5 space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-neutral-500">Order Reference</span>
                    <span className="font-mono font-semibold text-neutral-900 break-all text-right">
                      {verifyResult.tx_ref || returnParams.txRef || '—'}
                    </span>
                  </div>
                  {verifyResult.transaction_id && (
                    <div className="flex justify-between gap-4">
                      <span className="text-neutral-500">Transaction ID</span>
                      <span className="font-mono text-neutral-800 break-all text-right">
                        {verifyResult.transaction_id}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <span className="text-neutral-500">Status</span>
                    <span
                      className={`font-semibold uppercase text-xs px-2 py-0.5 rounded-xs ${
                        isSuccess
                          ? 'bg-emerald-100 text-emerald-800'
                          : isPending
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {verifyResult.status}
                    </span>
                  </div>
                  {verifyResult.amount !== undefined && (
                    <div className="flex justify-between gap-4">
                      <span className="text-neutral-500">Amount</span>
                      <span className="font-bold text-neutral-900 tabular-nums">
                        {verifyResult.currency || ''} {verifyResult.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                  )}
                  {verifyResult.order?.customerEmail && (
                    <div className="flex justify-between gap-4">
                      <span className="text-neutral-500">Receipt Email</span>
                      <span className="text-neutral-900 break-all text-right">
                        {verifyResult.order.customerEmail}
                      </span>
                    </div>
                  )}
                  {verifyResult.order && (
                    <div className="flex justify-between gap-4">
                      <span className="text-neutral-500">Shipping Protection</span>
                      <span className="text-neutral-900">
                        {verifyResult.order.shippingProtection
                          ? 'Included ($10 Refund Guarantee)'
                          : 'Not added'}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  {isPending && (
                    <button
                      type="button"
                      onClick={() => runVerification(verifyResult.tx_ref || returnParams.txRef, verifyResult.transaction_id || returnParams.transactionId)}
                      className="px-6 py-3 bg-[#121212] text-white text-sm font-heading font-semibold uppercase tracking-wider rounded-sm hover:bg-neutral-800 flex items-center gap-2 cursor-pointer"
                    >
                      <RefreshCw className="w-4 h-4" />
                      <span>Re-check Status</span>
                    </button>
                  )}
                  {!isSuccess && (
                    <button
                      type="button"
                      onClick={handleResetToCheckout}
                      className="px-6 py-3 bg-[#055c38] hover:bg-[#044a2d] text-white text-sm font-heading font-semibold uppercase tracking-wider rounded-sm cursor-pointer"
                    >
                      Return to Checkout
                    </button>
                  )}
                  {isSuccess && (verifyResult.tx_ref || returnParams.txRef) && (
                    <button
                      type="button"
                      onClick={() => {
                        const ref = verifyResult.tx_ref || returnParams.txRef;
                        try {
                          localStorage.setItem('auratint_last_tracking_ref', ref);
                        } catch {
                          // ignore
                        }
                        try {
                          window.history.pushState({}, '', `/track?ref=${encodeURIComponent(ref)}`);
                        } catch {
                          // ignore
                        }
                        onNavigate('/track');
                      }}
                      className="px-6 py-3 bg-[#055c38] hover:bg-[#044a2d] text-white text-sm font-heading font-semibold uppercase tracking-wider rounded-sm flex items-center gap-2 cursor-pointer"
                    >
                      <Truck className="w-4 h-4" />
                      <span>Track Package</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('/')}
                    className="px-6 py-3 border border-neutral-300 text-neutral-800 text-sm font-heading font-semibold uppercase tracking-wider rounded-sm hover:bg-neutral-100 cursor-pointer"
                  >
                    Continue Shopping
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ===== STANDARD CHECKOUT FORM =====
  return (
    <div className="bg-neutral-50 min-h-[78vh] py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-neutral-200">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('/cart')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 hover:text-neutral-900 mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Cart</span>
            </button>
            <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900">
              Secure Checkout
            </h1>
          </div>
          <div className="flex items-center gap-2 text-xs text-neutral-600 bg-white border border-neutral-200 rounded-md px-3.5 py-2.5">
            <Lock className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>Server-verified payment via Flutterwave</span>
          </div>
        </div>

        {/* Readiness Notice (non-secret status only) */}
        {configStatus && !configStatus.configured && (
          <div className="mb-8 p-4 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="text-sm space-y-1">
              <p className="font-semibold">
                Flutterwave server credentials are not configured yet
              </p>
              <p className="text-xs text-amber-900 leading-relaxed">
                Add <code className="font-mono bg-amber-100 px-1 rounded-xs">FLW_CLIENT_ID</code>,{' '}
                <code className="font-mono bg-amber-100 px-1 rounded-xs">FLW_CLIENT_SECRET</code>,{' '}
                <code className="font-mono bg-amber-100 px-1 rounded-xs">FLW_ENCRYPTION_KEY</code>, and{' '}
                <code className="font-mono bg-amber-100 px-1 rounded-xs">FLW_WEBHOOK_SECRET_HASH</code> in{' '}
                <strong>Settings → Secrets</strong> to process real sandbox or live payments. Credentials remain strictly server-side.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Customer & Payment Form */}
          <form
            onSubmit={handleInitializePayment}
            className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 sm:p-8 shadow-xs space-y-7"
          >
            {/* Contact Information */}
            <div className="space-y-4">
              <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-neutral-900 border-b border-neutral-100 pb-2">
                1. Customer Details
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="flw-name" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    Full Name *
                  </label>
                  <input
                    id="flw-name"
                    type="text"
                    required
                    minLength={2}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Chidinma Okafor"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="flw-email" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="flw-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="flw-phone" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    Phone Number *
                  </label>
                  <input
                    id="flw-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+234 801 234 5678"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
              </div>
            </div>

            {/* Shipping Address */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-neutral-900">
                  2. Shipping Address
                </h2>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-xs uppercase tracking-wide">
                  <Truck className="w-3 h-3 shrink-0" />
                  <span>Worldwide Shipping</span>
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="flw-address" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    Street Address *
                  </label>
                  <input
                    id="flw-address"
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street, building, or suite"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="flw-city" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    City *
                  </label>
                  <input
                    id="flw-city"
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Lagos"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="flw-state" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    State / Region *
                  </label>
                  <input
                    id="flw-state"
                    type="text"
                    required
                    value={stateRegion}
                    onChange={(e) => setStateRegion(e.target.value)}
                    placeholder="Lagos State"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="flw-postal" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    Postal Code *
                  </label>
                  <input
                    id="flw-postal"
                    type="text"
                    required
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="100001"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
                <div>
                  <label htmlFor="flw-country" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    Country *
                  </label>
                  <input
                    id="flw-country"
                    type="text"
                    required
                    value={countryName}
                    onChange={(e) => setCountryName(e.target.value)}
                    placeholder="Nigeria"
                    className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
              </div>
            </div>

            {/* Payment Amount & Currency */}
            <div className="space-y-4">
              <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-neutral-900 border-b border-neutral-100 pb-2">
                3. Payment Currency & Amount
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="flw-currency" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    Currency *
                  </label>
                  <select
                    id="flw-currency"
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  >
                    {CHECKOUT_CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="flw-amount" className="block text-xs font-semibold uppercase tracking-wide text-neutral-700 mb-1.5">
                    Amount ({currency}) *
                  </label>
                  <input
                    id="flw-amount"
                    type="number"
                    min="1"
                    step="0.01"
                    required
                    value={useCustomAmount ? customAmount : calculatedAmount.toFixed(2)}
                    onChange={(e) => {
                      setUseCustomAmount(true);
                      setCustomAmount(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm font-semibold tabular-nums border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                </div>
              </div>

              {useCustomAmount && cartItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setUseCustomAmount(false);
                    setCustomAmount('');
                  }}
                  className="text-xs font-semibold text-neutral-600 underline hover:text-black cursor-pointer"
                >
                  Reset amount to calculated cart total ({formatMoney(calculatedAmount, selectedCurrency.symbol, currency)})
                </button>
              )}

              <div className="p-3.5 bg-neutral-50 border border-neutral-200 rounded-md flex items-center gap-3 text-xs text-neutral-600">
                <CreditCard className="w-4 h-4 text-neutral-700 shrink-0" />
                <span>
                  Clicking pay creates a secure session on our server and redirects you to Flutterwave to finish with card, bank transfer, USSD, or mobile money.
                </span>
              </div>
            </div>

            {/* Error Banner */}
            {submitError && (
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-900 flex items-start gap-2.5 text-sm">
                <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Session Initialized Card (safe redirect link fallback for iframes) */}
            {initResult && (
              <div className="p-5 rounded-lg bg-emerald-50 border border-emerald-300 space-y-3">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                  <div className="text-sm text-emerald-950">
                    <p className="font-semibold">Payment session created</p>
                    <p className="text-xs text-emerald-800 mt-0.5 font-mono">
                      Ref: {initResult.tx_ref}
                    </p>
                  </div>
                </div>

                {initResult.redirectUrl && isSafeHttpsUrl(initResult.redirectUrl) ? (
                  <a
                    href={initResult.redirectUrl}
                    target="_top"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-4 bg-[#055c38] hover:bg-[#044a2d] text-white font-heading font-bold uppercase tracking-wider text-sm rounded-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Continue to Flutterwave Checkout</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <p className="text-xs text-emerald-900">
                    Session registered server-side without an external redirect link. Check verification status after payment completes:
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => runVerification(initResult.tx_ref, initResult.flwChargeId || '')}
                  className="text-xs font-semibold text-emerald-800 underline hover:text-emerald-950 cursor-pointer"
                >
                  Already paid? Verify status now
                </button>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-[#055c38] hover:bg-[#044a2d] disabled:bg-neutral-400 text-white font-heading font-bold uppercase tracking-wider text-base rounded-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Initializing Secure Payment...</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>
                    Pay {formatMoney(effectiveAmount, selectedCurrency.symbol, currency)} {currency}
                  </span>
                </>
              )}
            </button>
          </form>

          {/* Right: Order Summary */}
          <aside className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 shadow-xs space-y-5 lg:sticky lg:top-6">
            <h2 className="font-heading text-lg font-bold uppercase tracking-wide text-neutral-900 border-b border-neutral-200 pb-3">
              Order Summary
            </h2>

            {activeTier.discountPercent > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-md p-3 flex items-center gap-2 text-xs text-amber-900 font-medium">
                <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>{activeTier.badge || `${activeTier.discountPercent}% Volume Discount Active`}</strong> on car tint kits
                </span>
              </div>
            )}

            {cartItems.length === 0 ? (
              <div className="py-6 text-center space-y-2 border border-dashed border-neutral-200 rounded-lg bg-neutral-50/70">
                <p className="text-sm font-semibold text-neutral-800">No items in cart</p>
                <p className="text-xs text-neutral-500 px-4">
                  Enter a custom payment amount on the left for an invoice, or browse AuraTint products first.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/products/smarttint-pro-instant-privacy-climate-control')}
                  className="mt-1 text-xs font-semibold text-[#b20000] underline cursor-pointer"
                >
                  Shop AuraTint Kits
                </button>
              </div>
            ) : (
              <div className="divide-y divide-neutral-100 max-h-80 overflow-y-auto pr-1">
                {cartItems.map((item) => {
                  const lineTotal = item.price * item.quantity * selectedCurrency.usdRate;
                  return (
                    <div key={item.id} className="py-3.5 flex gap-3.5 items-start">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-16 h-16 object-cover rounded-sm border border-neutral-200 bg-neutral-50 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between gap-2">
                          <h3 className="text-sm font-semibold text-neutral-900 leading-tight">
                            {item.title}
                          </h3>
                          <span className="text-sm font-bold text-neutral-900 tabular-nums shrink-0">
                            {formatMoney(lineTotal, selectedCurrency.symbol, currency)}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-500 mt-0.5 line-clamp-2">
                          {item.variantTitle}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-neutral-600">
                            Qty: {item.quantity}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-1.5 py-0.2 rounded-xs uppercase tracking-wide">
                            <Truck className="w-2.5 h-2.5 text-emerald-700 shrink-0" />
                            <span>Worldwide Shipping</span>
                          </span>
                          {item.customSheet && (item.tierDiscountPercent ?? 0) > 0 && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-xs">
                              {item.tierDiscountPercent}% Bulk Savings
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Shipping Protection Toggle */}
            <div
              onClick={() => onToggleShippingProtection(!shippingProtection)}
              className={`p-3.5 rounded-lg border-2 transition-all cursor-pointer ${
                shippingProtection
                  ? 'border-emerald-600 bg-emerald-50/70'
                  : 'border-neutral-200 bg-white hover:border-neutral-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-start gap-2.5">
                  <div
                    className={`p-1.5 rounded-full shrink-0 mt-0.5 ${
                      shippingProtection
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-200 text-neutral-500'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-heading font-bold text-xs uppercase text-neutral-900 tracking-wide">
                        Shipping Protection
                      </span>
                      <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-xs uppercase">
                        Recommended
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-600 mt-1 leading-snug">
                      <strong>$10 extra for shipping protection</strong> so any loss or damages is refunded by the company.
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-xs text-neutral-900 block tabular-nums">
                    +{formatMoney(SHIPPING_PROTECTION_PRICE * selectedCurrency.usdRate, selectedCurrency.symbol, currency)}
                  </span>
                  <input
                    type="checkbox"
                    checked={shippingProtection}
                    onChange={(e) => onToggleShippingProtection(e.target.checked)}
                    onClick={(e) => e.stopPropagation()}
                    className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500 cursor-pointer mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Promo Code */}
            {!promoApplied ? (
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code (e.g. AURA10)"
                  className="flex-1 text-xs px-3 py-2 bg-white border border-neutral-300 rounded-sm uppercase focus:outline-hidden focus:border-black"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-neutral-900 text-white text-xs font-semibold uppercase rounded-sm hover:bg-black transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </form>
            ) : (
              <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-sm flex items-center justify-between">
                <span>Promo applied: 10% extra discount</span>
                <button
                  type="button"
                  onClick={() => setPromoApplied(false)}
                  className="text-[10px] font-semibold underline cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            {/* Breakdown */}
            <div className="space-y-2 text-sm border-t border-neutral-200 pt-4">
              <div className="flex justify-between">
                <span className="text-neutral-600">Items Subtotal</span>
                <span className="font-semibold text-neutral-900 tabular-nums">
                  {formatMoney(discountedSubtotalUsd * selectedCurrency.usdRate, selectedCurrency.symbol, currency)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Shipping</span>
                <span className="font-semibold text-neutral-800">Worldwide</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-600">Shipping Protection</span>
                <span className="tabular-nums text-neutral-900 font-medium">
                  {shippingProtection
                    ? `+${formatMoney(protectionUsd * selectedCurrency.usdRate, selectedCurrency.symbol, currency)}`
                    : formatMoney(0, selectedCurrency.symbol, currency)}
                </span>
              </div>
              <div className="flex justify-between pt-3 border-t border-neutral-200 font-heading font-bold text-lg text-neutral-900">
                <span>Total Due</span>
                <span className="tabular-nums">
                  {formatMoney(effectiveAmount, selectedCurrency.symbol, currency)} {currency}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 text-[11px] text-neutral-500 pt-1">
              <span>✓ 30-Day Guarantee</span>
              <span>•</span>
              <span>✓ Worldwide Shipping</span>
              <span>•</span>
              <span>✓ Verified Webhook</span>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
