import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Globe,
  Loader2,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Truck,
  XCircle,
} from 'lucide-react';
import { OrderTrackingResponse, PageRoute } from '../types';
import { REGIONAL_DELIVERY_TIMEFRAMES } from '../data/shippingEstimates';

interface TrackOrderPageProps {
  onNavigate: (route: PageRoute) => void;
}

const LAST_REF_KEY = 'auratint_last_tracking_ref';

function formatTimestamp(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

function getStatusBanner(status: OrderTrackingResponse['status']) {
  switch (status) {
    case 'successful':
      return {
        label: 'Verified & In Fulfillment',
        className: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />,
      };
    case 'pending':
      return {
        label: 'Pending Payment Confirmation',
        className: 'bg-amber-100 text-amber-800 border-amber-300',
        icon: <Clock className="w-4 h-4 text-amber-700 shrink-0" />,
      };
    case 'cancelled':
      return {
        label: 'Order Cancelled',
        className: 'bg-neutral-200 text-neutral-800 border-neutral-300',
        icon: <XCircle className="w-4 h-4 text-neutral-700 shrink-0" />,
      };
    default:
      return {
        label: 'Payment Not Completed',
        className: 'bg-red-100 text-red-800 border-red-300',
        icon: <XCircle className="w-4 h-4 text-red-700 shrink-0" />,
      };
  }
}

export const TrackOrderPage: React.FC<TrackOrderPageProps> = ({ onNavigate }) => {
  const [referenceInput, setReferenceInput] = useState('');
  const [lastSavedRef, setLastSavedRef] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tracking, setTracking] = useState<OrderTrackingResponse | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const performLookup = useCallback(async (rawRef: string) => {
    const cleaned = rawRef.trim().toUpperCase();
    if (!cleaned) {
      setErrorMsg('Please paste your order reference number to track your package.');
      return;
    }

    setErrorMsg(null);
    setTracking(null);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/orders/track?ref=${encodeURIComponent(cleaned)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorMsg(
          data.error ||
            'Could not find a shipment with that reference number. Please check your receipt and try again.'
        );
        return;
      }

      setTracking(data as OrderTrackingResponse);
      try {
        window.history.replaceState({}, '', `/track?ref=${encodeURIComponent(cleaned)}`);
      } catch {
        // ignore iframe history limits
      }
    } catch {
      setErrorMsg('Unable to reach our tracking service right now. Please try again in a moment.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Auto-load reference from ?ref= query param and surface last local ref chip
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LAST_REF_KEY);
      if (saved) setLastSavedRef(saved);
    } catch {
      // ignore storage restrictions
    }

    const params = new URLSearchParams(window.location.search);
    const queryRef = params.get('ref')?.trim();
    if (queryRef) {
      const normalized = queryRef.toUpperCase();
      setReferenceInput(normalized);
      void performLookup(normalized);
    }
  }, [performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(referenceInput);
  };

  const handleCopyRef = (value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedRef(true);
    setTimeout(() => setCopiedRef(false), 2000);
  };

  const statusMeta = tracking ? getStatusBanner(tracking.status) : null;

  return (
    <div className="bg-neutral-50 min-h-[82vh] py-12 sm:py-16">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Hero Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-900 text-white text-[11px] font-semibold uppercase tracking-wider">
            <Truck className="w-3.5 h-3.5 text-emerald-400" />
            <span>No Login Required</span>
          </div>
          <h1 className="font-heading text-3xl sm:text-5xl font-bold uppercase tracking-tight text-neutral-950">
            Track Your Order
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 max-w-xl mx-auto">
            Paste the reference number generated after your payment to check parcel progress and your estimated delivery window by destination.
          </p>
        </div>

        {/* Lookup Form Card */}
        <div className="bg-white border border-neutral-200 rounded-xl shadow-xs p-5 sm:p-8 space-y-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <label
              htmlFor="track-order-reference"
              className="block text-xs font-bold uppercase tracking-wider text-neutral-700"
            >
              Order Reference Number
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="track-order-reference"
                  type="text"
                  value={referenceInput}
                  onChange={(e) => setReferenceInput(e.target.value)}
                  placeholder="Paste reference (e.g. AT-MY92PO7M-46CE0433)"
                  className="w-full pl-10 pr-4 py-3 text-sm font-mono uppercase border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                />
              </div>
              <button
                id="track-order-submit-btn"
                type="submit"
                disabled={isLoading}
                className="px-7 py-3 bg-[#055c38] hover:bg-[#044a2d] disabled:bg-neutral-400 text-white font-heading font-bold uppercase tracking-wider text-sm rounded-sm transition-colors flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Tracking...</span>
                  </>
                ) : (
                  <>
                    <span>Track Package</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </form>

          {lastSavedRef && referenceInput.trim().toUpperCase() !== lastSavedRef && (
            <div className="flex items-center flex-wrap gap-2 text-xs text-neutral-600 pt-1">
              <span>Recent order on this device:</span>
              <button
                type="button"
                onClick={() => {
                  setReferenceInput(lastSavedRef);
                  void performLookup(lastSavedRef);
                }}
                className="font-mono font-semibold text-[#055c38] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xs hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                {lastSavedRef}
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-md text-xs sm:text-sm text-red-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* Tracking Result Card */}
        {tracking && statusMeta && (
          <div className="bg-white border border-neutral-200 rounded-xl shadow-xs overflow-hidden">
            {/* Top summary header */}
            <div className="bg-neutral-950 text-white p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                  Tracking Reference
                </span>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="font-mono text-lg sm:text-xl font-bold tracking-wide text-white break-all">
                    {tracking.txRef}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyRef(tracking.txRef)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-xs bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors cursor-pointer"
                  >
                    {copiedRef ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedRef ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide border self-start sm:self-center ${statusMeta.className}`}
              >
                {statusMeta.icon}
                <span>{statusMeta.label}</span>
              </span>
            </div>

            {/* Key Delivery Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200 border-b border-neutral-200 bg-neutral-50">
              <div className="p-5 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#b20000]" />
                  <span>Destination</span>
                </span>
                <p className="font-heading text-base font-bold text-neutral-900">
                  {tracking.destination.city
                    ? `${tracking.destination.city}, ${tracking.destination.country}`
                    : tracking.destination.country}
                </p>
                <p className="text-xs text-neutral-500">{tracking.shipping.zoneLabel}</p>
              </div>

              <div className="p-5 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-[#055c38]" />
                  <span>Shipping Method</span>
                </span>
                <p className="font-heading text-base font-bold text-neutral-900 leading-snug">
                  {tracking.shipping.serviceLevel}
                </p>
                <p className="text-xs text-neutral-500">End-to-End Tracked</p>
              </div>

              <div className="p-5 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-neutral-700" />
                  <span>Estimated Arrival</span>
                </span>
                <p className="font-heading text-base font-bold text-[#055c38]">
                  {tracking.shipping.minBusinessDays}–{tracking.shipping.maxBusinessDays} Business Days
                </p>
                <p className="text-xs text-neutral-600">{tracking.shipping.estimatedWindowText}</p>
              </div>
            </div>

            {/* Shipment Timeline */}
            <div className="p-6 sm:p-8 space-y-6">
              <h2 className="font-heading text-base font-bold uppercase tracking-wider text-neutral-900">
                Delivery Progress
              </h2>

              <ol className="relative border-l-2 border-neutral-200 ml-3 space-y-6">
                {tracking.timeline.map((step) => {
                  const dotClass =
                    step.state === 'completed'
                      ? 'bg-[#055c38] border-[#055c38] text-white'
                      : step.state === 'current'
                      ? 'bg-amber-500 border-amber-500 text-white'
                      : step.state === 'inactive'
                      ? 'bg-red-600 border-red-600 text-white'
                      : 'bg-white border-neutral-300 text-neutral-400';

                  return (
                    <li key={step.id} className="ml-6">
                      <span
                        className={`absolute -left-[13px] flex items-center justify-center w-6 h-6 rounded-full border-2 ${dotClass}`}
                      >
                        {step.state === 'completed' ? (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        ) : step.state === 'current' ? (
                          <Clock className="w-3.5 h-3.5" />
                        ) : step.state === 'inactive' ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : (
                          <span className="w-1.5 h-1.5 rounded-full bg-neutral-300" />
                        )}
                      </span>

                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3
                            className={`text-sm font-bold ${
                              step.state === 'upcoming' ? 'text-neutral-500' : 'text-neutral-900'
                            }`}
                          >
                            {step.title}
                          </h3>
                          {step.timestamp && (
                            <span className="text-[11px] font-mono text-neutral-500">
                              {formatTimestamp(step.timestamp)}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-600">{step.description}</p>
                        <p className="text-[11px] font-semibold text-neutral-500 flex items-center gap-1 pt-0.5">
                          <MapPin className="w-3 h-3" />
                          <span>{step.location}</span>
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {/* Package Contents */}
              <div className="pt-4 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5" />
                    <span>Package Contents ({tracking.itemCount} {tracking.itemCount === 1 ? 'item' : 'items'})</span>
                  </h3>
                  {tracking.items.length > 0 ? (
                    <ul className="text-xs text-neutral-700 space-y-0.5">
                      {tracking.items.map((item, idx) => (
                        <li key={`${item.title}-${idx}`}>
                          <strong>{item.quantity}×</strong> {item.title}
                          {item.variantTitle ? ` — ${item.variantTitle}` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-neutral-600">AuraTint Custom Order</p>
                  )}
                </div>

                {tracking.shippingProtection && (
                  <div className="inline-flex items-center gap-2 px-3 py-2 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-900 shrink-0 self-start sm:self-center">
                    <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
                    <span className="font-semibold">100% Transit Protection Active</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Global Courier Timeframe Reference Table */}
        <div className="bg-white border border-neutral-200 rounded-xl shadow-xs overflow-hidden">
          <div className="px-6 py-5 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg font-bold uppercase tracking-tight text-neutral-900 flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#b20000]" />
                <span>Estimated Delivery Timeframes by Region</span>
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Estimated transit times in business days, excluding weekends & public holidays.
              </p>
            </div>
            <span className="inline-flex items-center text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-xs self-start sm:self-center shrink-0">
              Tracked Worldwide
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-200 text-[11px] uppercase tracking-wider text-neutral-500">
                <tr>
                  <th className="px-6 py-3">Destination Zone</th>
                  <th className="px-4 py-3">Service Level</th>
                  <th className="px-6 py-3 text-right">Delivery Window</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {REGIONAL_DELIVERY_TIMEFRAMES.map((row) => (
                  <tr key={row.region} className="hover:bg-neutral-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-neutral-900">{row.region}</p>
                      <p className="text-[11px] text-neutral-500 mt-0.5">{row.examples}</p>
                    </td>
                    <td className="px-4 py-3.5 text-neutral-600 whitespace-nowrap">{row.serviceTier}</td>
                    <td className="px-6 py-3.5 text-right font-bold text-[#055c38] whitespace-nowrap">{row.timeframe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Help strip */}
        <div className="text-center text-xs text-neutral-600">
          Need help with your shipment?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/pages/contact')}
            className="font-semibold text-[#b20000] hover:underline cursor-pointer"
          >
            Contact AuraTint Support
          </button>
        </div>
      </div>
    </div>
  );
};
