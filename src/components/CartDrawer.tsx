import React, { useState } from 'react';
import { X, Trash2, Plus, Minus, Lock, CheckCircle2, ArrowRight, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { CartItem, Country } from '../types';
import { SHIPPING_PROTECTION_PRICE, getTierForQuantity } from '../data/siteData';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onProceedCheckout: () => void;
  currentCountry: Country;
  shippingProtection: boolean;
  onToggleShippingProtection: (enabled: boolean) => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onProceedCheckout,
  currentCountry,
  shippingProtection,
  onToggleShippingProtection
}) => {
  const [discountCode, setDiscountCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);

  if (!isOpen) return null;

  const carKitQuantity = cartItems
    .filter((it) => !it.customSheet)
    .reduce((acc, it) => acc + it.quantity, 0);
  const activeTier = getTierForQuantity(carKitQuantity);

  const rawSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discountMultiplier = discountApplied ? 0.9 : 1.0;
  const itemsSubtotal = rawSubtotal * discountMultiplier;
  
  const protectionAmount = shippingProtection ? SHIPPING_PROTECTION_PRICE : 0;
  const finalTotal = itemsSubtotal + protectionAmount;

  const convertedItemsSubtotal = (itemsSubtotal * currentCountry.rate).toFixed(2);
  const convertedProtection = (SHIPPING_PROTECTION_PRICE * currentCountry.rate).toFixed(2);
  const convertedFinalTotal = (finalTotal * currentCountry.rate).toFixed(2);

  const handleApplyDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    if (discountCode.trim().toUpperCase() === 'AURA10' || discountCode.trim().length > 2) {
      setDiscountApplied(true);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 transition-opacity backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="px-6 py-5 border-b border-neutral-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold font-heading uppercase tracking-wide text-neutral-900">
                Your Cart
              </h2>
              <span className="text-xs bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-full font-medium">
                {cartItems.reduce((acc, it) => acc + it.quantity, 0)} items
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 text-neutral-400 hover:text-black rounded-full hover:bg-neutral-100 transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Notice */}
          <div className="bg-emerald-50 px-6 py-3 border-b border-emerald-100 flex items-center gap-2 text-xs text-emerald-800 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Congratulations! You've qualified for <strong>Free Worldwide Express Shipping</strong></span>
          </div>

          {/* Tier Volume Discount Alert */}
          {activeTier.discountPercent > 0 && (
            <div className="bg-amber-50 px-6 py-2.5 border-b border-amber-200 flex items-center gap-2 text-xs text-amber-900 font-medium">
              <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
              <span><strong>{activeTier.badge || `${activeTier.discountPercent}% Volume Discount Active`}</strong>: Applied to all units in cart!</span>
            </div>
          )}

          {/* Cart Content */}
          <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-neutral-100">
            {cartItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center text-neutral-400 mb-4">
                  <X className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-heading font-medium text-neutral-900 mb-1">
                  Your cart is empty
                </h3>
                <p className="text-sm text-neutral-500 max-w-xs mb-6">
                  Add the AuraTint™ Smart Window Tint to experience instant privacy and heat control.
                </p>
                <button
                  onClick={onClose}
                  className="px-6 py-3 bg-[#121212] text-white text-sm font-semibold uppercase tracking-wider rounded-sm hover:bg-neutral-800 transition-colors"
                >
                  Continue Shopping
                </button>
              </div>
            ) : (
              cartItems.map((item) => (
                <div key={item.id} className="py-4 flex gap-4">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-20 h-20 object-cover rounded-sm border border-neutral-100 bg-neutral-50 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="text-sm font-semibold text-neutral-900 leading-tight">
                        {item.title}
                      </h4>
                      <button
                        onClick={() => onRemoveItem(item.id)}
                        className="text-neutral-400 hover:text-red-600 transition-colors p-1"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <p className="text-xs text-neutral-500 mt-0.5">
                      {item.variantTitle}
                    </p>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-1.5 py-0.2 rounded-xs uppercase tracking-wide">
                        <Truck className="w-2.5 h-2.5 text-emerald-700 shrink-0" />
                        <span>Free Shipping on All Items</span>
                      </span>
                      {item.customSheet && (item.tierDiscountPercent ?? 0) > 0 && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded-xs">
                          {item.tierDiscountPercent}% Bulk Savings
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      {/* Stepper */}
                      <div className="flex items-center border border-neutral-300 rounded-sm overflow-hidden">
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, -1)}
                          className="px-2 py-1 text-neutral-600 hover:bg-neutral-100 transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 py-1 text-xs font-semibold text-neutral-900 min-w-[28px] text-center">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQuantity(item.id, 1)}
                          className="px-2 py-1 text-neutral-600 hover:bg-neutral-100 transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Price */}
                      <div className="text-right">
                        <span className="text-sm font-bold text-neutral-900">
                          {currentCountry.symbol}{(item.price * item.quantity * currentCountry.rate).toFixed(2)} {currentCountry.currency}
                        </span>
                        {item.originalPrice > item.price && (
                          <span className="text-xs text-neutral-400 line-through block">
                            {currentCountry.symbol}{(item.originalPrice * item.quantity * currentCountry.rate).toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer with Subtotal & Checkout */}
          {cartItems.length > 0 && (
            <div className="px-6 py-5 border-t border-neutral-200 bg-neutral-50/50 space-y-4">
              {/* Discount Code */}
              {!discountApplied ? (
                <form onSubmit={handleApplyDiscount} className="flex gap-2">
                  <input
                    type="text"
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value)}
                    placeholder="Discount code (e.g. AURA10)"
                    className="flex-1 text-xs px-3 py-2 bg-white border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black uppercase"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 bg-neutral-800 text-white text-xs font-semibold rounded-sm hover:bg-black transition-colors"
                  >
                    Apply
                  </button>
                </form>
              ) : (
                <div className="text-xs bg-emerald-50 text-emerald-800 p-2 rounded-sm flex justify-between items-center">
                  <span>Code Applied: 10% Extra VIP Discount!</span>
                  <button
                    type="button"
                    onClick={() => setDiscountApplied(false)}
                    className="text-neutral-500 hover:text-black font-semibold text-[10px]"
                  >
                    Remove
                  </button>
                </div>
              )}

              {/* SHIPPING PROTECTION SELECTION BOX */}
              <div 
                onClick={() => onToggleShippingProtection(!shippingProtection)}
                className={`p-3 rounded-md border-2 transition-all cursor-pointer ${
                  shippingProtection 
                    ? 'border-emerald-600 bg-emerald-50/70 shadow-xs' 
                    : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2">
                    <div className={`p-1 rounded-full shrink-0 mt-0.5 ${shippingProtection ? 'bg-emerald-600 text-white' : 'bg-neutral-200 text-neutral-500'}`}>
                      <ShieldCheck className="w-3.5 h-3.5" />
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
                      <p className="text-[11px] text-neutral-600 mt-0.5 leading-snug">
                        <strong>$10 extra for shipping protection</strong> so any loss or damages is refunded by the company.
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-xs text-neutral-900 block">
                      +{currentCountry.symbol}{convertedProtection}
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

              {/* Subtotal & Breakdown */}
              <div className="space-y-1.5 text-xs text-neutral-600">
                <div className="flex justify-between items-center">
                  <span>Items subtotal</span>
                  <span className="font-semibold text-neutral-900">
                    {currentCountry.symbol}{convertedItemsSubtotal}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Shipping</span>
                  <span className="font-semibold text-emerald-700">FREE Express</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Shipping Protection</span>
                  <span className={shippingProtection ? "font-semibold text-neutral-900" : "text-neutral-400"}>
                    {shippingProtection ? `+${currentCountry.symbol}${convertedProtection}` : "$0.00"}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-neutral-200 text-sm">
                  <span className="font-heading font-bold uppercase text-neutral-900">Estimated Total</span>
                  <span className="font-bold text-base text-neutral-900">
                    {currentCountry.symbol}{convertedFinalTotal} {currentCountry.currency}
                  </span>
                </div>
                <p className="text-[10px] text-neutral-500 pt-0.5">
                  Taxes included. Discounts and free express worldwide shipping included.
                </p>
              </div>

              {/* Checkout Button */}
              <button
                type="button"
                onClick={onProceedCheckout}
                className="w-full py-4 bg-[#055c38] hover:bg-[#044c2e] text-white font-heading font-semibold uppercase tracking-wider text-base rounded-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Check out • {currentCountry.symbol}{convertedFinalTotal}</span>
              </button>

              <div className="flex items-center justify-center gap-4 text-[11px] text-neutral-500 pt-1">
                <span>✓ 30-Day Guarantee</span>
                <span>•</span>
                <span>✓ SSL 256-bit Encryption</span>
                <span>•</span>
                <span>✓ Free Shipping</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
