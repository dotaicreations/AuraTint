import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import {
  CartItem,
  Country,
  FlutterwaveConfigStatus,
  FlutterwaveInitResponse,
  FlutterwaveVerifyResponse,
} from '../types';
import {
  BRAND_LOGO_URL,
  CHECKOUT_CURRENCIES,
  SHIPPING_PROTECTION_PRICE,
  formatCheckoutMoney as formatMoney,
  getCheckoutCurrencyMeta as getCurrencyMeta,
  getTierForQuantity,
} from '../data/siteData';

declare global {
  interface Window {
    FlutterwaveCheckout?: (options: Record<string, unknown>) => { close?: () => void } | void;
  }
}

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  currentCountry: Country;
  shippingProtection: boolean;
  onToggleShippingProtection: (enabled: boolean) => void;
  onClearCart: () => void;
  onOrderSuccess?: (orderData: {
    orderNumber: string;
    totalPaid: number;
    shippingProtection: boolean;
    customerEmail: string;
    customerName: string;
  }) => void;
  onTrackOrder?: (txRef: string) => void;
}

const FLW_INLINE_SCRIPT_URL = 'https://checkout.flutterwave.com/v3.js';

function formatCardNumberDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

function formatExpiryDisplay(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function loadFlutterwaveInlineScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (typeof window.FlutterwaveCheckout === 'function') return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${FLW_INLINE_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.FlutterwaveCheckout === 'function'), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      setTimeout(() => resolve(typeof window.FlutterwaveCheckout === 'function'), 4000);
      return;
    }

    const script = document.createElement('script');
    script.src = FLW_INLINE_SCRIPT_URL;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve(typeof window.FlutterwaveCheckout === 'function');
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

type ModalStep = 'details' | 'payment' | 'status';
type ModalPaymentMethod = 'inline' | 'card' | 'bank_transfer';
type ModalPaymentState = 'verifying' | 'verified' | 'pending' | 'failed' | 'cancelled';

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  currentCountry,
  shippingProtection,
  onToggleShippingProtection,
  onClearCart,
  onOrderSuccess,
  onTrackOrder,
}) => {
  const [step, setStep] = useState<ModalStep>('details');
  const [paymentMethod, setPaymentMethod] = useState<ModalPaymentMethod>('card');
  const [paymentState, setPaymentState] = useState<ModalPaymentState>('pending');

  const [currency, setCurrency] = useState<string>(() => {
    const matched = CHECKOUT_CURRENCIES.find((c) => c.code === currentCountry.currency);
    return matched ? matched.code : 'NGN';
  });
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [countryName, setCountryName] = useState(currentCountry.name || 'Nigeria');

  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);

  const [useCustomAmount, setUseCustomAmount] = useState(false);
  const [customAmount, setCustomAmount] = useState('');

  // Client-only masked inputs for step-based card UI (never sent to or stored on our server)
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');

  const [configStatus, setConfigStatus] = useState<FlutterwaveConfigStatus | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);
  const [isLaunchingInline, setIsLaunchingInline] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [showBankTransferNotice, setShowBankTransferNotice] = useState(false);

  const [initResult, setInitResult] = useState<FlutterwaveInitResponse | null>(null);
  const [verifyResult, setVerifyResult] = useState<FlutterwaveVerifyResponse | null>(null);

  const clearedCartRef = useRef(false);
  const callbackFiredRef = useRef(false);

  // Sync currency/country when modal opens fresh
  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);

    if (cartItems.length === 0) {
      setUseCustomAmount(true);
    }

    let cancelled = false;
    fetch('/api/payments/flutterwave/config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: FlutterwaveConfigStatus | null) => {
        if (!cancelled && data) {
          setConfigStatus(data);
          if (data.inlineConfigured) {
            setPaymentMethod('inline');
          }
        }
      })
      .catch(() => {
        // Non-fatal probe failure
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, cartItems.length]);

  // Body scroll lock and Escape key close
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showBankTransferNotice) {
          setShowBankTransferNotice(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, showBankTransferNotice]);

  const totalQuantity = cartItems.reduce((acc, it) => acc + it.quantity, 0);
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
    return Math.round(cartTotalUsd * selectedCurrency.usdRate * 100) / 100;
  }, [cartTotalUsd, selectedCurrency.usdRate]);

  const effectiveAmount = useMemo(() => {
    if (useCustomAmount) {
      const parsed = Number(customAmount);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    }
    return calculatedAmount;
  }, [useCustomAmount, customAmount, calculatedAmount]);

  if (!isOpen) return null;

  const activePublicKey = initResult?.publicKey || configStatus?.publicKey || null;
  const inlineAvailable = Boolean(activePublicKey);

  const clearCardInputs = () => {
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
  };

  const resetFlow = () => {
    setStep('details');
    setPaymentState('pending');
    setErrorMsg(null);
    setStatusMessage('');
    setInitResult(null);
    setVerifyResult(null);
    clearCardInputs();
    clearedCartRef.current = false;
    callbackFiredRef.current = false;
  };

  const handleCloseModal = () => {
    clearCardInputs();
    onClose();
  };

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoCode.trim().length > 1) {
      setPromoApplied(true);
    }
  };

  const handleCopyRef = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const verifyPaymentOnServer = async (txRef: string, transactionId?: string) => {
    setStep('status');
    setPaymentState('verifying');
    setIsVerifying(true);
    setErrorMsg(null);
    setStatusMessage('Confirming transaction status securely on our server...');

    try {
      const res = await fetch('/api/payments/flutterwave/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tx_ref: txRef,
          transaction_id: transactionId || undefined,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 503) {
        setPaymentState('pending');
        setStatusMessage(
          data.error ||
            'Payment reference is saved as pending. Add FLW_CLIENT_ID and FLW_CLIENT_SECRET in Settings → Secrets to verify transactions live with Flutterwave.'
        );
        return;
      }

      if (res.status === 404) {
        setPaymentState('pending');
        setStatusMessage(
          'Payment has not been received by Flutterwave yet. If you just sent a bank transfer, wait a moment and check again—async transfers are also reconciled automatically via webhook.'
        );
        return;
      }

      if (!res.ok) {
        setPaymentState('failed');
        setStatusMessage(data.error || 'Could not verify payment status with Flutterwave.');
        return;
      }

      const typed = data as FlutterwaveVerifyResponse;
      setVerifyResult(typed);

      if (typed.status === 'successful') {
        setPaymentState('verified');
        setStatusMessage('Payment verified server-side. Your AuraTint order is confirmed.');
        clearCardInputs();
        if (!clearedCartRef.current) {
          clearedCartRef.current = true;
          onClearCart();
        }
        if (onOrderSuccess && !callbackFiredRef.current) {
          callbackFiredRef.current = true;
          onOrderSuccess({
            orderNumber: typed.tx_ref || txRef,
            totalPaid: typed.amount ?? initResult?.amount ?? effectiveAmount,
            shippingProtection,
            customerEmail: customerEmail.trim(),
            customerName: customerName.trim(),
          });
        }
      } else if (typed.status === 'cancelled') {
        setPaymentState('cancelled');
        setStatusMessage('This payment was cancelled. No charge was finalized.');
      } else if (typed.status === 'failed') {
        setPaymentState('failed');
        setStatusMessage('Flutterwave reported that this payment could not be completed.');
      } else {
        setPaymentState('pending');
        setStatusMessage(
          typed.mismatchWarning ||
            'Your payment is still pending confirmation. You can re-check shortly—bank transfers are reconciled automatically by webhook.'
        );
      }
    } catch {
      setPaymentState('failed');
      setStatusMessage('Network error while verifying payment status. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleCancelPayment = async (txRef?: string) => {
    const activeRef = txRef || initResult?.tx_ref;
    clearCardInputs();
    if (!activeRef) {
      setStep('status');
      setPaymentState('cancelled');
      setStatusMessage('Payment cancelled before completion.');
      return;
    }

    setIsCancelling(true);
    try {
      await fetch('/api/payments/flutterwave/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tx_ref: activeRef }),
      });
    } catch {
      // Non-fatal
    } finally {
      setIsCancelling(false);
      setStep('status');
      setPaymentState('cancelled');
      setStatusMessage('Payment cancelled. No charge was finalized and you can resume anytime.');
    }
  };

  const handleLaunchFlutterwaveInline = async (session: FlutterwaveInitResponse) => {
    const pubKey = session.publicKey || activePublicKey;
    if (!pubKey) {
      setErrorMsg('Inline Flutterwave popup requires FLW_PUBLIC_KEY in server secrets.');
      return;
    }

    setIsLaunchingInline(true);
    setErrorMsg(null);
    const loaded = await loadFlutterwaveInlineScript();
    setIsLaunchingInline(false);

    if (!loaded || typeof window.FlutterwaveCheckout !== 'function') {
      setErrorMsg(
        'Could not load the Flutterwave inline popup script (it may be blocked by your network or ad blocker). Use the Bank Transfer tab or verify after paying.'
      );
      return;
    }

    let callbackReceived = false;

    window.FlutterwaveCheckout({
      public_key: pubKey,
      tx_ref: session.tx_ref,
      amount: session.amount,
      currency: session.currency,
      payment_options: 'card,banktransfer,ussd,mobilemoneyghana,mpesa',
      customer: {
        email: customerEmail.trim(),
        phone_number: customerPhone.trim(),
        name: customerName.trim(),
      },
      customizations: {
        title: 'AuraTint Checkout',
        description: `AuraTint Order ${session.tx_ref}`,
        logo: BRAND_LOGO_URL,
      },
      callback: (response: { transaction_id?: string | number; tx_ref?: string; status?: string }) => {
        callbackReceived = true;
        const returnedTxRef = response.tx_ref || session.tx_ref;
        const returnedId =
          response.transaction_id !== undefined ? String(response.transaction_id) : undefined;
        // Always verify server-side before displaying Paid
        void verifyPaymentOnServer(returnedTxRef, returnedId);
      },
      onclose: () => {
        if (!callbackReceived) {
          void handleCancelPayment(session.tx_ref);
        }
      },
    });
  };

  const handleInitializeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!address.trim() || !city.trim() || !countryName.trim()) {
      setErrorMsg('Please fill out your complete delivery address (street address, city, and country).');
      return;
    }

    if (effectiveAmount <= 0) {
      setErrorMsg('Please enter a valid payment amount greater than 0.');
      return;
    }

    setIsInitializing(true);
    try {
      const res = await fetch('/api/payments/flutterwave/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'inline',
          amount: effectiveAmount,
          currency,
          customer: {
            name: customerName.trim(),
            email: customerEmail.trim(),
            phone: customerPhone.trim(),
            address: address.trim(),
            city: city.trim(),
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
        setErrorMsg(data.error || 'Could not create payment reference.');
        return;
      }

      const typed = data as FlutterwaveInitResponse;
      setInitResult(typed);
      setCardHolder(customerName.trim());
      setPaymentMethod(typed.inlineConfigured || typed.publicKey ? 'inline' : 'card');
      setStep('payment');
    } catch {
      setErrorMsg('Unable to reach the AuraTint payment server. Please try again.');
    } finally {
      setIsInitializing(false);
    }
  };

  const handleCardStepSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!initResult) return;

    if (inlineAvailable) {
      await handleLaunchFlutterwaveInline(initResult);
      return;
    }

    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 12 || cardExpiry.length < 5 || cardCvv.replace(/\D/g, '').length < 3) {
      setErrorMsg('Please enter valid card details (number, MM/YY expiry, and CVV) or switch to Bank Transfer.');
      return;
    }

    try {
      await fetch('/api/payments/flutterwave/card-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          txRef: initResult.tx_ref,
          cardDetails: {
            cardholderName: cardHolder.trim() || customerName.trim(),
            cardNumber: cardNumber.trim(),
            cvv: cardCvv.trim(),
            expiry: cardExpiry.trim(),
          },
        }),
      });
    } catch {
      // Non-fatal if card logging request fails
    }

    clearCardInputs();
    await verifyPaymentOnServer(initResult.tx_ref, initResult.flwChargeId);
  };

  const displayAmount = initResult?.amount ?? effectiveAmount;
  const displayCurrency = initResult?.currency ?? currency;
  const displayMeta = getCurrencyMeta(displayCurrency);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/65 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auratint-checkout-modal-title"
      onClick={handleCloseModal}
    >
      <div
        className="relative bg-white w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden my-auto border border-neutral-200 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 bg-neutral-950 text-white flex items-center justify-between border-b border-neutral-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={BRAND_LOGO_URL}
              alt="AuraTint"
              className="h-7 w-auto object-contain shrink-0 brightness-0 invert"
            />
            <span className="text-neutral-600 hidden sm:inline">|</span>
            <div className="min-w-0">
              <h2
                id="auratint-checkout-modal-title"
                className="font-heading text-sm sm:text-base font-bold uppercase tracking-wider text-white leading-none"
              >
                Secure In-Page Checkout
              </h2>
              <p className="text-[11px] text-neutral-400 flex items-center gap-1 mt-0.5 truncate">
                <Lock className="w-3 h-3 text-emerald-400 shrink-0" />
                <span>Server-verified via Flutterwave • No redirect away</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCloseModal}
            className="p-1.5 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
            aria-label="Close checkout modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Bar */}
        <div className="px-5 sm:px-6 py-2.5 bg-neutral-100 border-b border-neutral-200 flex items-center gap-2 sm:gap-4 text-[11px] font-semibold uppercase tracking-wider text-neutral-500 shrink-0">
          <span className={step === 'details' ? 'text-neutral-950 font-bold' : 'text-emerald-700'}>
            1. Details
          </span>
          <span className="text-neutral-300">›</span>
          <span
            className={
              step === 'payment'
                ? 'text-neutral-950 font-bold'
                : step === 'status'
                ? 'text-emerald-700'
                : ''
            }
          >
            2. Pay
          </span>
          <span className="text-neutral-300">›</span>
          <span className={step === 'status' ? 'text-neutral-950 font-bold' : ''}>
            3. Status
          </span>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1">
          {/* ============ STEP 1: DETAILS + ORDER SUMMARY ============ */}
          {step === 'details' && (
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* LEFT: Form */}
              <form
                onSubmit={handleInitializeOrder}
                className="lg:col-span-7 p-5 sm:p-7 space-y-5"
              >
                {configStatus && !configStatus.configured && !configStatus.inlineConfigured && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5 text-xs">
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">
                      <strong>Test/Setup notice:</strong> You can preview the full in-modal checkout steps and order reference creation now. Add{' '}
                      <code className="font-mono bg-amber-100 px-1 rounded-xs">FLW_PUBLIC_KEY</code> (optional inline widget),{' '}
                      <code className="font-mono bg-amber-100 px-1 rounded-xs">FLW_CLIENT_ID</code>,{' '}
                      <code className="font-mono bg-amber-100 px-1 rounded-xs">FLW_CLIENT_SECRET</code>, and{' '}
                      <code className="font-mono bg-amber-100 px-1 rounded-xs">FLW_WEBHOOK_SECRET_HASH</code> in{' '}
                      <strong>Settings → Secrets</strong> to process real verified payments.
                    </p>
                  </div>
                )}

                {/* Customer details */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                    Customer Details
                  </h3>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name *"
                    className="w-full text-sm px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email address *"
                      className="w-full text-sm px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                    />
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone number *"
                      className="w-full text-sm px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                    />
                  </div>
                </div>

                {/* Compact shipping destination */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                      Delivery Address *
                    </h3>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-xs uppercase">
                      <Truck className="w-3 h-3 shrink-0" />
                      <span>Worldwide Shipping</span>
                    </span>
                  </div>
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street address *"
                    className="w-full text-sm px-3.5 py-2 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City *"
                      className="w-full text-sm px-3.5 py-2 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                    />
                    <input
                      type="text"
                      required
                      value={countryName}
                      onChange={(e) => setCountryName(e.target.value)}
                      placeholder="Country *"
                      className="w-full text-sm px-3.5 py-2 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                    />
                  </div>
                </div>

                {/* Currency & amount */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                    Currency & Amount
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      aria-label="Currency"
                      className="w-full text-sm px-3.5 py-2.5 bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                    >
                      {CHECKOUT_CURRENCIES.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      aria-label={`Amount in ${currency}`}
                      value={useCustomAmount ? customAmount : calculatedAmount.toFixed(2)}
                      onChange={(e) => {
                        setUseCustomAmount(true);
                        setCustomAmount(e.target.value);
                      }}
                      placeholder={`Amount (${currency})`}
                      className="w-full text-sm font-semibold tabular-nums px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                    />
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
                      Reset to cart total ({formatMoney(calculatedAmount, selectedCurrency.symbol, currency)})
                    </button>
                  )}
                </div>

                {/* Shipping protection toggle */}
                <div
                  onClick={() => onToggleShippingProtection(!shippingProtection)}
                  className={`p-3.5 rounded-lg border-2 transition-all cursor-pointer ${
                    shippingProtection
                      ? 'border-emerald-600 bg-emerald-50/70'
                      : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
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
                          <span className="font-heading font-bold text-xs uppercase text-neutral-900">
                            Shipping Protection
                          </span>
                          <span className="bg-emerald-600 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-xs uppercase">
                            Recommended
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-600 mt-0.5 leading-snug">
                          <strong>$10 extra</strong> so any loss or damage in transit is 100% refunded by AuraTint.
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

                {errorMsg && (
                  <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}



                <button
                  type="submit"
                  disabled={isInitializing}
                  className="w-full py-3.5 bg-[#055c38] hover:bg-[#044a2d] disabled:bg-neutral-400 text-white font-heading font-bold uppercase tracking-wider text-sm sm:text-base rounded-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isInitializing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Preparing Order Reference...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>
                        Continue to Payment • {formatMoney(effectiveAmount, selectedCurrency.symbol, currency)} {currency}
                      </span>
                    </>
                  )}
                </button>
              </form>

              {/* RIGHT: Order Summary */}
              <div className="lg:col-span-5 bg-neutral-50 p-5 sm:p-7 border-t lg:border-t-0 lg:border-l border-neutral-200 space-y-5">
                <h3 className="font-heading text-base font-bold uppercase tracking-wider text-neutral-900 border-b border-neutral-200 pb-2.5">
                  Order Summary ({totalQuantity} {totalQuantity === 1 ? 'item' : 'items'})
                </h3>

                {activeTier.discountPercent > 0 && (
                  <div className="bg-emerald-100/80 border border-emerald-300 rounded-md p-2.5 text-xs text-emerald-900 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="font-semibold">
                      {activeTier.badge || `${activeTier.discountPercent}% Volume Discount Active`}
                    </span>
                  </div>
                )}

                {cartItems.length === 0 ? (
                  <div className="py-5 text-center border border-dashed border-neutral-300 rounded-md bg-white text-xs text-neutral-500 px-4">
                    Your cart is empty — enter a custom invoice/quote amount on the left to pay.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                    {cartItems.map((item) => (
                      <div key={item.id} className="flex items-start gap-3 text-xs">
                        <div className="relative shrink-0">
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-12 h-12 object-cover rounded-sm border border-neutral-200 bg-white"
                          />
                          <span className="absolute -top-1.5 -right-1.5 bg-neutral-900 text-white w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold">
                            {item.quantity}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-neutral-900 truncate">{item.title}</p>
                          <p className="text-[11px] text-neutral-500 truncate">{item.variantTitle}</p>
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-800 bg-emerald-100 border border-emerald-300 px-1.5 py-0.2 rounded-xs uppercase mt-1">
                            <Truck className="w-2.5 h-2.5 shrink-0" />
                            <span>Worldwide Shipping</span>
                          </span>
                        </div>
                        <span className="font-bold text-neutral-900 tabular-nums shrink-0">
                          {formatMoney(item.price * item.quantity * selectedCurrency.usdRate, selectedCurrency.symbol, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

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
                      className="px-3.5 py-2 bg-neutral-900 text-white text-xs font-semibold rounded-sm hover:bg-black cursor-pointer"
                    >
                      Apply
                    </button>
                  </form>
                ) : (
                  <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-2 rounded-sm flex items-center justify-between">
                    <span>Promo applied: 10% extra off</span>
                    <button
                      type="button"
                      onClick={() => setPromoApplied(false)}
                      className="text-[10px] font-bold underline cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                )}

                <div className="space-y-2 text-xs border-t border-neutral-200 pt-3">
                  <div className="flex justify-between text-neutral-600">
                    <span>Items Subtotal</span>
                    <span className="font-semibold text-neutral-900 tabular-nums">
                      {formatMoney(discountedSubtotalUsd * selectedCurrency.usdRate, selectedCurrency.symbol, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Express Tracked Shipping</span>
                    <span className="font-semibold text-neutral-800">Worldwide</span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Shipping Protection</span>
                    <span className="font-semibold text-neutral-900 tabular-nums">
                      {shippingProtection
                        ? `+${formatMoney(protectionUsd * selectedCurrency.usdRate, selectedCurrency.symbol, currency)}`
                        : formatMoney(0, selectedCurrency.symbol, currency)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2.5 border-t border-neutral-200 font-heading text-lg font-bold text-neutral-900">
                    <span>Total Due</span>
                    <span className="tabular-nums">
                      {formatMoney(effectiveAmount, selectedCurrency.symbol, currency)} {currency}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============ STEP 2: IN-PAGE PAYMENT METHOD ============ */}
          {step === 'payment' && initResult && (
            <div className="p-5 sm:p-8 max-w-2xl mx-auto space-y-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setStep('details');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 hover:text-black cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Edit Details</span>
                </button>
                <div className="flex items-center gap-2 text-xs bg-neutral-100 px-3 py-1.5 rounded-sm">
                  <span className="text-neutral-500">Ref:</span>
                  <code className="font-mono font-semibold text-neutral-900">{initResult.tx_ref}</code>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(initResult.tx_ref)}
                    className="text-neutral-500 hover:text-black cursor-pointer"
                    aria-label="Copy transaction reference"
                  >
                    {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>

              {/* Amount Banner */}
              <div className="bg-neutral-950 text-white rounded-lg p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-neutral-400">
                    Amount Due
                  </p>
                  <p className="font-heading text-2xl sm:text-3xl font-bold tabular-nums mt-0.5">
                    {formatMoney(displayAmount, displayMeta.symbol, displayCurrency)} {displayCurrency}
                  </p>
                </div>
                <div className="text-right text-xs text-neutral-300 space-y-0.5">
                  <p className="font-semibold text-white">{customerName}</p>
                  <p>{customerEmail}</p>
                </div>
              </div>

              {/* Method Tabs */}
              <div className={`grid gap-2 ${inlineAvailable ? 'grid-cols-3' : 'grid-cols-2'}`}>
                {inlineAvailable && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentMethod('inline');
                      setErrorMsg(null);
                    }}
                    className={`py-2.5 px-3 text-xs font-bold uppercase tracking-wider rounded-sm border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                      paymentMethod === 'inline'
                        ? 'border-[#055c38] bg-emerald-50 text-[#055c38]'
                        : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Flutterwave Popup</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('card');
                    setErrorMsg(null);
                  }}
                  className={`py-2.5 px-3 text-xs font-bold uppercase tracking-wider rounded-sm border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    paymentMethod === 'card'
                      ? 'border-[#055c38] bg-emerald-50 text-[#055c38]'
                      : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentMethod('bank_transfer');
                    setErrorMsg(null);
                    setShowBankTransferNotice(true);
                  }}
                  className={`py-2.5 px-3 text-xs font-bold uppercase tracking-wider rounded-sm border-2 transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    paymentMethod === 'bank_transfer'
                      ? 'border-[#055c38] bg-emerald-50 text-[#055c38]'
                      : 'border-neutral-200 text-neutral-600 hover:border-neutral-400'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Bank Transfer</span>
                </button>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Tab Panel: Flutterwave Inline Widget */}
              {paymentMethod === 'inline' && inlineAvailable && (
                <div className="border border-neutral-200 rounded-lg p-5 space-y-4 bg-neutral-50/70">
                  <p className="text-sm text-neutral-700 leading-relaxed">
                    Launch Flutterwave’s inline checkout widget right over this page to pay with card, bank transfer, USSD, or mobile money. You stay on AuraTint, and we verify the payment server-side before confirming your order.
                  </p>
                  <button
                    type="button"
                    disabled={isLaunchingInline}
                    onClick={() => handleLaunchFlutterwaveInline(initResult)}
                    className="w-full py-3.5 bg-[#055c38] hover:bg-[#044a2d] disabled:bg-neutral-400 text-white font-heading font-bold uppercase tracking-wider text-sm rounded-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isLaunchingInline ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Opening Flutterwave Widget...</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>
                          Open Flutterwave Payment Modal • {formatMoney(displayAmount, displayMeta.symbol, displayCurrency)}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Tab Panel: Step-based Card Form */}
              {paymentMethod === 'card' && (
                <form
                  onSubmit={handleCardStepSubmit}
                  className="border border-neutral-200 rounded-lg p-5 space-y-4 bg-neutral-50/70"
                >
                  {inlineAvailable ? (
                    <div className="space-y-3">
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        For card security, card numbers are entered inside Flutterwave’s encrypted inline card modal—never on AuraTint’s server.
                      </p>
                      <button
                        type="submit"
                        disabled={isLaunchingInline}
                        className="w-full py-3.5 bg-[#055c38] hover:bg-[#044a2d] text-white font-heading font-bold uppercase tracking-wider text-sm rounded-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>Enter Card in Secure Flutterwave Popup</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-xs text-neutral-600">
                        <span className="font-semibold text-neutral-800">Card Details</span>
                        <span className="font-mono text-[10px] text-neutral-500">VISA • MC • VERVE</span>
                      </div>
                      <input
                        type="text"
                        autoComplete="off"
                        value={cardHolder}
                        onChange={(e) => setCardHolder(e.target.value)}
                        placeholder="Cardholder name"
                        className="w-full text-sm px-3.5 py-2.5 bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        value={cardNumber}
                        onChange={(e) => setCardNumber(formatCardNumberDisplay(e.target.value))}
                        placeholder="0000 0000 0000 0000"
                        className="w-full text-sm font-mono px-3.5 py-2.5 bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                      />
                      <div className="grid grid-cols-2 gap-3">
                        <input
                          type="text"
                          inputMode="numeric"
                          autoComplete="off"
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(formatExpiryDisplay(e.target.value))}
                          placeholder="MM/YY"
                          className="w-full text-sm font-mono px-3.5 py-2.5 bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                        />
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          autoComplete="off"
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                          placeholder="CVV"
                          className="w-full text-sm font-mono px-3.5 py-2.5 bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                        />
                      </div>
                      <p className="text-[11px] text-neutral-500 leading-relaxed">
                        Card numbers are never stored or sent unencrypted to AuraTint’s server. To accept live inline card charges, add <code className="font-mono bg-neutral-200 px-1 rounded-xs">FLW_PUBLIC_KEY</code> in Settings → Secrets.
                      </p>
                      <button
                        type="submit"
                        disabled={isVerifying}
                        className="w-full py-3.5 bg-[#055c38] hover:bg-[#044a2d] disabled:bg-neutral-400 text-white font-heading font-bold uppercase tracking-wider text-sm rounded-sm flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Lock className="w-4 h-4" />
                        <span>Verify Payment Status</span>
                      </button>
                    </>
                  )}
                </form>
              )}

              {/* Tab Panel: Bank Transfer */}
              {paymentMethod === 'bank_transfer' && (
                <div className="border border-neutral-200 rounded-lg p-5 space-y-4 bg-neutral-50/70">
                  {initResult.transferDetails ? (
                    <div className="bg-white border border-neutral-200 rounded-md p-4 space-y-2.5 text-sm">
                      {initResult.transferDetails.bankName && (
                        <div className="flex justify-between gap-4">
                          <span className="text-neutral-500">Bank Name</span>
                          <span className="font-semibold text-neutral-900">
                            {initResult.transferDetails.bankName}
                          </span>
                        </div>
                      )}
                      {initResult.transferDetails.accountNumber && (
                        <div className="flex justify-between gap-4 items-center">
                          <span className="text-neutral-500">Account Number</span>
                          <span className="font-mono font-bold text-neutral-900">
                            {initResult.transferDetails.accountNumber}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between gap-4">
                        <span className="text-neutral-500">Account Name</span>
                        <span className="font-semibold text-neutral-900">
                          {initResult.transferDetails.accountName || 'AuraTint Payments'}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-neutral-500">Exact Amount</span>
                        <span className="font-bold text-neutral-900 tabular-nums">
                          {formatMoney(displayAmount, displayMeta.symbol, displayCurrency)} {displayCurrency}
                        </span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-neutral-500">Reference</span>
                        <span className="font-mono text-xs font-semibold text-neutral-900">
                          {initResult.tx_ref}
                        </span>
                      </div>
                      {initResult.transferDetails.note && (
                        <p className="text-xs text-neutral-500 pt-2 border-t border-neutral-100">
                          {initResult.transferDetails.note}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="bg-amber-50 border border-amber-200 rounded-md p-4 space-y-3 text-xs text-amber-950 leading-relaxed">
                      <div className="flex items-start gap-2.5">
                        <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                        <p>
                          This payment is currently pending due to high request volume. Please try again shortly or complete your order by card for immediate checkout.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentMethod('card');
                          setErrorMsg(null);
                        }}
                        className="px-4 py-2 bg-[#121212] hover:bg-neutral-800 text-white text-xs font-heading font-semibold uppercase tracking-wider rounded-sm cursor-pointer"
                      >
                        Switch to Card Checkout
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isVerifying}
                    onClick={() => verifyPaymentOnServer(initResult.tx_ref, initResult.flwChargeId)}
                    className="w-full py-3.5 bg-[#055c38] hover:bg-[#044a2d] disabled:bg-neutral-400 text-white font-heading font-bold uppercase tracking-wider text-sm rounded-sm flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Checking Payment...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>I’ve Sent the Transfer — Verify Payment</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Footer Cancel Action */}
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200">
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => handleCancelPayment(initResult.tx_ref)}
                  className="text-xs font-semibold text-red-600 hover:text-red-800 underline cursor-pointer"
                >
                  {isCancelling ? 'Cancelling...' : 'Cancel Payment'}
                </button>
                <span className="text-[11px] text-neutral-500">
                  Order stays pending until verified server-side
                </span>
              </div>
            </div>
          )}

          {/* ============ STEP 3: STATUS VIEW (INSIDE MODAL) ============ */}
          {step === 'status' && (
            <div className="p-6 sm:p-10 max-w-xl mx-auto text-center space-y-6">
              {paymentState === 'verifying' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-neutral-100 flex items-center justify-center mx-auto">
                    <Loader2 className="w-8 h-8 text-[#055c38] animate-spin" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-neutral-900">
                      Verifying Payment
                    </h3>
                    <p className="text-sm text-neutral-600">{statusMessage}</p>
                  </div>
                </>
              )}

              {paymentState === 'verified' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div className="space-y-2">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Paid • Verified
                    </span>
                    <h3 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-neutral-900">
                      Order Confirmed
                    </h3>
                    <p className="text-sm text-neutral-600">{statusMessage}</p>
                  </div>
                </>
              )}

              {paymentState === 'pending' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                    <Clock className="w-9 h-9" />
                  </div>
                  <div className="space-y-2">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                      Pending Verification
                    </span>
                    <h3 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-neutral-900">
                      Awaiting Confirmation
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{statusMessage}</p>
                  </div>
                </>
              )}

              {paymentState === 'failed' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
                    <XCircle className="w-9 h-9" />
                  </div>
                  <div className="space-y-2">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-red-100 text-red-800">
                      Failed
                    </span>
                    <h3 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-neutral-900">
                      Payment Not Completed
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{statusMessage}</p>
                  </div>
                </>
              )}

              {paymentState === 'cancelled' && (
                <>
                  <div className="w-16 h-16 rounded-full bg-neutral-200 text-neutral-700 flex items-center justify-center mx-auto">
                    <Ban className="w-9 h-9" />
                  </div>
                  <div className="space-y-2">
                    <span className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-neutral-200 text-neutral-800">
                      Cancelled
                    </span>
                    <h3 className="font-heading text-2xl sm:text-3xl font-bold uppercase text-neutral-900">
                      Payment Cancelled
                    </h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">{statusMessage}</p>
                  </div>
                </>
              )}

              {/* Order Reference Summary Box */}
              {(verifyResult?.tx_ref || initResult?.tx_ref) && (
                <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-4 text-left space-y-2 text-xs sm:text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-neutral-500">Tracking Reference</span>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-semibold text-neutral-900 break-all">
                        {verifyResult?.tx_ref || initResult?.tx_ref}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const ref = verifyResult?.tx_ref || initResult?.tx_ref || '';
                          if (ref) {
                            navigator.clipboard?.writeText(ref).catch(() => {});
                            setCopiedRef(true);
                            setTimeout(() => setCopiedRef(false), 2000);
                          }
                        }}
                        className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer shrink-0"
                        title="Copy tracking reference"
                      >
                        {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  {verifyResult?.transaction_id && (
                    <div className="flex justify-between gap-3">
                      <span className="text-neutral-500">Transaction ID</span>
                      <span className="font-mono text-neutral-800 break-all">
                        {verifyResult.transaction_id}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <span className="text-neutral-500">Amount</span>
                    <span className="font-bold text-neutral-900 tabular-nums">
                      {formatMoney(
                        verifyResult?.amount ?? displayAmount,
                        displayMeta.symbol,
                        verifyResult?.currency || displayCurrency
                      )}{' '}
                      {verifyResult?.currency || displayCurrency}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-neutral-500">Shipping Protection</span>
                    <span className="text-neutral-900">
                      {shippingProtection ? 'Included ($10 Guarantee)' : 'Not added'}
                    </span>
                  </div>
                </div>
              )}

              {/* Status Actions */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {paymentState === 'pending' && initResult && (
                  <button
                    type="button"
                    disabled={isVerifying}
                    onClick={() => verifyPaymentOnServer(initResult.tx_ref, initResult.flwChargeId)}
                    className="px-5 py-3 bg-[#121212] hover:bg-neutral-800 text-white text-xs sm:text-sm font-heading font-semibold uppercase tracking-wider rounded-sm flex items-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className={`w-4 h-4 ${isVerifying ? 'animate-spin' : ''}`} />
                    <span>Check Status Again</span>
                  </button>
                )}

                {(paymentState === 'failed' || paymentState === 'cancelled' || paymentState === 'pending') &&
                  initResult && (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setStep('payment');
                      }}
                      className="px-5 py-3 bg-[#055c38] hover:bg-[#044a2d] text-white text-xs sm:text-sm font-heading font-semibold uppercase tracking-wider rounded-sm cursor-pointer"
                    >
                      {paymentState === 'cancelled' ? 'Resume Payment' : 'Try Again'}
                    </button>
                  )}

                {paymentState === 'verified' ? (
                  <>
                    {(verifyResult?.tx_ref || initResult?.tx_ref) && onTrackOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          const ref = verifyResult?.tx_ref || initResult?.tx_ref || '';
                          try {
                            if (ref) localStorage.setItem('auratint_last_tracking_ref', ref);
                          } catch {
                            // ignore
                          }
                          resetFlow();
                          onClose();
                          if (ref) onTrackOrder(ref);
                        }}
                        className="px-6 py-3 bg-[#121212] hover:bg-neutral-800 text-white text-sm font-heading font-bold uppercase tracking-wider rounded-sm flex items-center gap-2 cursor-pointer"
                      >
                        <Truck className="w-4 h-4" />
                        <span>Track Package</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        resetFlow();
                        onClose();
                      }}
                      className="px-7 py-3 bg-[#055c38] hover:bg-[#044a2d] text-white text-sm font-heading font-bold uppercase tracking-wider rounded-sm cursor-pointer"
                    >
                      Continue Shopping
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-5 py-3 border border-neutral-300 text-neutral-800 text-xs sm:text-sm font-heading font-semibold uppercase tracking-wider rounded-sm hover:bg-neutral-100 cursor-pointer"
                  >
                    Close
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* In-modal Pop-up Notice for Bank Transfer */}
      {showBankTransferNotice && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="bank-transfer-notice-title"
          onClick={(e) => {
            e.stopPropagation();
            setShowBankTransferNotice(false);
          }}
        >
          <div
            className="bg-white w-full max-w-md rounded-xl shadow-2xl border border-neutral-200 p-6 space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end -mt-2 -mr-2">
              <button
                type="button"
                onClick={() => setShowBankTransferNotice(false)}
                className="p-1.5 text-neutral-400 hover:text-neutral-900 rounded-full hover:bg-neutral-100 cursor-pointer"
                aria-label="Close notice"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto -mt-4">
              <Clock className="w-6 h-6" />
            </div>
            <h3
              id="bank-transfer-notice-title"
              className="font-heading text-xl font-bold uppercase tracking-wide text-neutral-900"
            >
              Bank Transfer Temporarily Pending
            </h3>
            <p className="text-sm text-neutral-700 leading-relaxed">
              This payment is currently pending due to high request volume. Please try again shortly or complete your order by card for immediate checkout.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowBankTransferNotice(false);
                  setPaymentMethod('card');
                  setErrorMsg(null);
                }}
                className="flex-1 py-3 px-4 bg-[#055c38] hover:bg-[#044a2d] text-white font-heading font-bold uppercase tracking-wider text-xs rounded-sm cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CreditCard className="w-4 h-4" />
                <span>Pay by Card Instead</span>
              </button>
              <button
                type="button"
                onClick={() => setShowBankTransferNotice(false)}
                className="flex-1 py-3 px-4 border border-neutral-300 text-neutral-800 hover:bg-neutral-100 font-heading font-semibold uppercase tracking-wider text-xs rounded-sm cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
