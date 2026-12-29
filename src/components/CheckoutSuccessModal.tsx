import React, { useState } from 'react';
import { CheckCircle, Package, ArrowRight, X, ShieldCheck, Copy, Check, Truck } from 'lucide-react';
import { Country, CartItem } from '../types';
import { SHIPPING_PROTECTION_PRICE } from '../data/siteData';

interface CheckoutSuccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  currentCountry: Country;
  shippingProtection?: boolean;
  onClearCart: () => void;
  orderDetails?: {
    orderNumber: string;
    totalPaid: number;
    shippingProtection: boolean;
    customerEmail?: string;
  } | null;
  onTrackOrder?: (orderNumber: string) => void;
}

export const CheckoutSuccessModal: React.FC<CheckoutSuccessModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  currentCountry,
  shippingProtection = true,
  onClearCart,
  orderDetails,
  onTrackOrder
}) => {
  const [copied, setCopied] = useState(false);
  if (!isOpen) return null;

  const orderNumber = orderDetails?.orderNumber || ("AT-" + Math.floor(100000 + Math.random() * 900000));
  const rawItemsTotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const protectionVal = (orderDetails ? orderDetails.shippingProtection : shippingProtection) ? SHIPPING_PROTECTION_PRICE : 0;
  const total = orderDetails ? orderDetails.totalPaid : ((rawItemsTotal + protectionVal) * currentCountry.rate);
  const isProtected = orderDetails ? orderDetails.shippingProtection : shippingProtection;

  const handleFinish = () => {
    onClearCart();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={handleFinish} />

      <div className="relative bg-white rounded-lg max-w-lg w-full shadow-2xl p-6 sm:p-8 z-10 text-center">
        <button
          onClick={handleFinish}
          className="absolute top-4 right-4 p-1 text-neutral-400 hover:text-black rounded-full"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4">
          <CheckCircle className="w-9 h-9" />
        </div>

        <h3 className="text-2xl font-bold font-heading uppercase text-neutral-900 mb-1">
          Thank You For Your Order!
        </h3>
        <p className="text-sm text-neutral-600 mb-4">
          Order confirmation has been sent to {orderDetails?.customerEmail || 'your email'}.
        </p>

        {/* Protection Alert Badge */}
        {isProtected && (
          <div className="mb-4 p-2.5 bg-emerald-50 border border-emerald-200 rounded-md flex items-center gap-2 text-left">
            <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="text-xs text-emerald-900">
              <span className="font-bold block">100% Refund & Replacement Protection Active</span>
              <span>Your parcel is guaranteed against transit loss, theft, or damage.</span>
            </div>
          </div>
        )}

        <div className="bg-neutral-50 rounded-md p-4 border border-neutral-200 text-left text-xs text-neutral-700 space-y-2 mb-6">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-2 font-medium gap-2">
            <span>Tracking Reference:</span>
            <div className="flex items-center gap-1.5">
              <span className="font-mono font-bold text-neutral-900">{orderNumber}</span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(orderNumber).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="p-1 text-neutral-500 hover:text-neutral-900 cursor-pointer"
                title="Copy tracking reference"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
          <div className="flex justify-between">
            <span>Estimated Delivery:</span>
            <span className="font-semibold text-emerald-700">Express Worldwide</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping:</span>
            <span className="font-semibold text-neutral-800">Worldwide Express</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping To:</span>
            <span className="font-semibold">{currentCountry.name}</span>
          </div>
          <div className="flex justify-between">
            <span>Shipping Protection:</span>
            <span className={isProtected ? "font-semibold text-emerald-700" : "text-neutral-500"}>
              {isProtected ? `Covered (+$${SHIPPING_PROTECTION_PRICE.toFixed(2)})` : "Not Selected"}
            </span>
          </div>
          <div className="flex justify-between border-t border-neutral-200 pt-2 font-bold text-neutral-900 text-sm">
            <span>Total Paid:</span>
            <span>{currentCountry.symbol}{Number(total).toFixed(2)} {currentCountry.currency}</span>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-center mb-6 text-xs text-neutral-500">
          <Package className="w-4 h-4 text-neutral-600" />
          <span>Tracking details will update once your parcel is dispatched.</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {onTrackOrder && (
            <button
              type="button"
              onClick={() => {
                try {
                  localStorage.setItem('auratint_last_tracking_ref', orderNumber);
                } catch {
                  // ignore
                }
                onClearCart();
                onClose();
                onTrackOrder(orderNumber);
              }}
              className="flex-1 py-3.5 bg-[#055c38] hover:bg-[#044a2d] text-white font-heading font-semibold uppercase tracking-wider text-sm rounded-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Truck className="w-4 h-4" />
              <span>Track Package</span>
            </button>
          )}
          <button
            onClick={handleFinish}
            className="flex-1 py-3.5 bg-[#121212] hover:bg-neutral-800 text-white font-heading font-semibold uppercase tracking-wider text-sm rounded-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
