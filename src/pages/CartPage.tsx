import React, { useState } from 'react';
import { Trash2, Plus, Minus, Lock, ArrowRight, ShoppingBag, ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { CartItem, Country, PageRoute } from '../types';
import { SHIPPING_PROTECTION_PRICE, getTierForQuantity } from '../data/siteData';

interface CartPageProps {
  cartItems: CartItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onProceedCheckout: () => void;
  onNavigate: (route: PageRoute) => void;
  currentCountry: Country;
  shippingProtection: boolean;
  onToggleShippingProtection: (enabled: boolean) => void;
}

export const CartPage: React.FC<CartPageProps> = ({
  cartItems,
  onUpdateQuantity,
  onRemoveItem,
  onProceedCheckout,
  onNavigate,
  currentCountry,
  shippingProtection,
  onToggleShippingProtection
}) => {
  const [discountCode, setDiscountCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);

  const carKitQuantity = cartItems
    .filter((it) => !it.customSheet)
    .reduce((acc, it) => acc + it.quantity, 0);
  const activeTier = getTierForQuantity(carKitQuantity);

  const rawSubtotal = cartItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const discountMultiplier = discountApplied ? 0.9 : 1.0;
  const itemsSubtotal = rawSubtotal * discountMultiplier;
  const protectionAmount = shippingProtection ? SHIPPING_PROTECTION_PRICE : 0;
  const finalTotal = itemsSubtotal + protectionAmount;

  const itemsSubtotalFormatted = (itemsSubtotal * currentCountry.rate).toFixed(2);
  const protectionFormatted = (SHIPPING_PROTECTION_PRICE * currentCountry.rate).toFixed(2);
  const finalTotalFormatted = (finalTotal * currentCountry.rate).toFixed(2);

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    if (discountCode.trim()) {
      setDiscountApplied(true);
    }
  };

  return (
    <div className="bg-white min-h-[75vh] py-10 sm:py-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-6 mb-8">
          <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900">
            Your Cart
          </h1>
          <button
            onClick={() => onNavigate('/products/smarttint-pro-instant-privacy-climate-control')}
            className="text-sm font-semibold text-neutral-600 hover:text-[#b20000] underline transition-colors"
          >
            Continue shopping
          </button>
        </div>

        {cartItems.length === 0 ? (
          <div className="text-center py-16 space-y-6">
            <div className="w-20 h-20 bg-neutral-100 rounded-full flex items-center justify-center mx-auto text-neutral-400">
              <ShoppingBag className="w-10 h-10" />
            </div>
            <h2 className="font-heading text-2xl font-bold uppercase text-neutral-800">
              Your cart is empty
            </h2>
            <p className="text-sm text-neutral-500 max-w-sm mx-auto">
              Ready to transform your drive with instant on-demand privacy and glare protection?
            </p>
            <div>
              <button
                onClick={() => onNavigate('/products/smarttint-pro-instant-privacy-climate-control')}
                className="px-8 py-4 bg-[#b20000] hover:bg-[#8f0000] text-white font-heading font-bold uppercase tracking-wider text-sm rounded-xs shadow-md transition-all cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
            <p className="text-xs text-neutral-400 pt-4">
              Have an account? <span className="underline cursor-pointer hover:text-black">Log in</span> to check out faster.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Tier Volume Discount Alert */}
            {activeTier.discountPercent > 0 && (
              <div className="bg-emerald-50 border border-emerald-300 rounded-md p-3.5 flex items-center gap-3 text-emerald-900 text-sm">
                <Sparkles className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <span className="font-bold">
                    {activeTier.badge || `Volume Discount: ${activeTier.discountPercent}% OFF`}
                  </span>
                  <span className="text-emerald-800 ml-2">
                    Congratulations! Multi-kit tier savings have been automatically applied to your order.
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {/* Left Items Table / List (col-span-8) */}
              <div className="lg:col-span-8 divide-y divide-neutral-200">
                {cartItems.map((item) => (
                  <div key={item.id} className="py-6 flex gap-4 sm:gap-6 items-start">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-24 h-24 sm:w-28 sm:h-28 object-cover rounded-md border border-neutral-200 bg-neutral-50 shrink-0"
                    />

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-heading text-lg font-bold text-neutral-900 uppercase">
                            {item.title}
                          </h3>
                          <p className="text-xs text-neutral-500">{item.variantTitle}</p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-2 py-0.5 rounded-xs uppercase tracking-wide">
                              <Truck className="w-3 h-3 text-emerald-700 shrink-0" />
                              <span>Free Shipping on All Items</span>
                            </span>
                            {(item.customSheet
                              ? item.tierDiscountPercent ?? 0
                              : activeTier.discountPercent) > 0 && (
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-xs border border-emerald-200">
                                {item.customSheet
                                  ? `${item.tierDiscountPercent}% Bulk Savings Active`
                                  : `${activeTier.discountPercent}% Tier Discount Active`}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => onRemoveItem(item.id)}
                          className="text-neutral-400 hover:text-red-600 transition-colors p-1"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                        {/* Quantity Stepper */}
                        <div className="flex items-center border border-neutral-300 rounded-sm overflow-hidden bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, -1)}
                            className="px-3 py-1.5 text-neutral-600 hover:bg-neutral-100 transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-4 py-1.5 text-sm font-semibold text-neutral-900 min-w-[36px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.id, 1)}
                            className="px-3 py-1.5 text-neutral-600 hover:bg-neutral-100 transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Total Line Price */}
                        <div className="text-right">
                          <span className="font-heading text-lg font-bold text-neutral-900">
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
                ))}
              </div>

              {/* Right Summary Card (col-span-4) */}
              <div className="lg:col-span-4 bg-neutral-50 rounded-lg p-6 border border-neutral-200 space-y-6 h-fit">
                <h2 className="font-heading text-lg font-bold uppercase tracking-wider text-neutral-900 border-b border-neutral-200 pb-3">
                  Order Summary
                </h2>

                {/* SHIPPING PROTECTION SELECTION BOX */}
                <div 
                  onClick={() => onToggleShippingProtection(!shippingProtection)}
                  className={`p-3.5 rounded-lg border-2 transition-all cursor-pointer ${
                    shippingProtection 
                      ? 'border-emerald-600 bg-emerald-50/70 shadow-xs' 
                      : 'border-neutral-200 bg-white hover:border-neutral-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className={`p-1.5 rounded-full shrink-0 mt-0.5 ${shippingProtection ? 'bg-emerald-600 text-white' : 'bg-neutral-200 text-neutral-500'}`}>
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-heading font-bold text-xs uppercase text-neutral-900 tracking-wide">
                            Shipping Protection
                          </span>
                          <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-xs uppercase">
                            Recommended
                          </span>
                        </div>
                        <p className="text-[11px] text-neutral-600 mt-1 leading-snug">
                          <strong>$10 extra for shipping protection</strong> so any loss or damages is refunded by the company.
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-bold text-xs text-neutral-900 block">
                        +{currentCountry.symbol}{protectionFormatted}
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

                {/* Promo code */}
                <form onSubmit={handleApply} className="flex gap-2">
                  <input
                    type="text"
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value)}
                    placeholder="Discount code"
                    className="flex-1 text-xs px-3 py-2 bg-white border border-neutral-300 rounded-sm uppercase focus:outline-hidden focus:border-black"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 bg-neutral-900 text-white text-xs font-semibold uppercase rounded-sm hover:bg-black transition-colors"
                  >
                    Apply
                  </button>
                </form>

                {discountApplied && (
                  <div className="text-xs bg-emerald-100 text-emerald-800 p-2 rounded-sm font-medium">
                    ✓ Special VIP Discount Applied (10% OFF)
                  </div>
                )}

                <div className="space-y-3 text-sm divide-y divide-neutral-200/80">
                  <div className="flex justify-between pt-2">
                    <span className="text-neutral-600">Items Subtotal</span>
                    <span className="font-semibold text-neutral-900">
                      {currentCountry.symbol}{itemsSubtotalFormatted}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span className="text-neutral-600">Shipping</span>
                    <span className="font-semibold text-emerald-700">FREE Worldwide</span>
                  </div>
                  <div className="flex justify-between pt-2">
                    <span className="text-neutral-600">Shipping Protection</span>
                    <span className={shippingProtection ? "font-semibold text-neutral-900" : "text-neutral-400"}>
                      {shippingProtection ? `+${currentCountry.symbol}${protectionFormatted}` : "$0.00"}
                    </span>
                  </div>
                  <div className="flex justify-between pt-3 font-heading font-bold text-lg text-neutral-900">
                    <span>Estimated Total</span>
                    <span>{currentCountry.symbol}{finalTotalFormatted} {currentCountry.currency}</span>
                  </div>
                </div>

                <p className="text-xs text-neutral-500">
                  Taxes included. Discounts and free express worldwide shipping included.
                </p>

                <button
                  type="button"
                  onClick={onProceedCheckout}
                  className="w-full py-4 bg-[#055c38] hover:bg-[#044a2d] text-white font-heading font-bold uppercase tracking-widest text-base rounded-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>Check Out • {currentCountry.symbol}{finalTotalFormatted}</span>
                </button>

                <div className="text-center pt-2">
                  <span className="text-xs text-neutral-500">
                    🔒 Guaranteed Safe & Secure Checkout
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
