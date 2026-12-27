import React, { useState } from 'react';
import { 
  X, ShieldCheck, Lock, CheckCircle2, Truck, CreditCard, 
  ChevronRight, AlertCircle, Sparkles, ArrowRight 
} from 'lucide-react';
import { CartItem, Country } from '../types';
import { SHIPPING_PROTECTION_PRICE, getTierForQuantity } from '../data/siteData';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  cartItems: CartItem[];
  currentCountry: Country;
  shippingProtection: boolean;
  onToggleShippingProtection: (enabled: boolean) => void;
  onOrderSuccess: (orderData: {
    orderNumber: string;
    totalPaid: number;
    shippingProtection: boolean;
    customerEmail: string;
    customerName: string;
  }) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  cartItems,
  currentCountry,
  shippingProtection,
  onToggleShippingProtection,
  onOrderSuccess
}) => {
  const [formData, setFormData] = useState({
    email: '',
    firstName: '',
    lastName: '',
    address: '',
    apartment: '',
    city: '',
    state: '',
    postalCode: '',
    cardNumber: '•••• •••• •••• 4242',
    cardExpiry: '12/28',
    cardCvc: '•••'
  });

  const [promoCode, setPromoCode] = useState('');
  const [promoApplied, setPromoApplied] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  if (!isOpen) return null;

  const totalQuantity = cartItems.reduce((acc, it) => acc + it.quantity, 0);
  const carKitQuantity = cartItems
    .filter((it) => !it.customSheet)
    .reduce((acc, it) => acc + it.quantity, 0);
  const activeTier = getTierForQuantity(carKitQuantity);

  // Subtotal of items
  const itemsSubtotal = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const promoMultiplier = promoApplied ? 0.9 : 1.0;
  const discountedItemsTotal = itemsSubtotal * promoMultiplier;

  // Shipping protection cost
  const protectionCost = shippingProtection ? SHIPPING_PROTECTION_PRICE : 0;
  
  // Total in USD
  const totalUSD = discountedItemsTotal + protectionCost;
  
  // Converted to local currency
  const convertedTotal = (totalUSD * currentCountry.rate).toFixed(2);
  const convertedItemsTotal = (discountedItemsTotal * currentCountry.rate).toFixed(2);
  const convertedProtection = (SHIPPING_PROTECTION_PRICE * currentCountry.rate).toFixed(2);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (promoCode.trim().length > 1) {
      setPromoApplied(true);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmitOrder = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);

    setTimeout(() => {
      setIsProcessing(false);
      const randomOrder = 'AT-' + Math.floor(100000 + Math.random() * 900000);
      onOrderSuccess({
        orderNumber: randomOrder,
        totalPaid: parseFloat(convertedTotal),
        shippingProtection,
        customerEmail: formData.email || 'customer@example.com',
        customerName: `${formData.firstName} ${formData.lastName}`.trim() || 'AuraTint Customer'
      });
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-xs animate-fade-in">
      <div className="relative bg-white w-full max-w-4xl rounded-xl shadow-2xl overflow-hidden my-6 border border-neutral-200">
        {/* Header */}
        <div className="px-6 py-4 bg-neutral-950 text-white flex items-center justify-between border-b border-neutral-800">
          <div className="flex items-center gap-3">
            <span className="font-heading text-xl font-bold tracking-wider uppercase text-white">
              Aura<span className="text-[#b20000]">Tint</span>™
            </span>
            <span className="text-neutral-400 text-xs hidden sm:inline">|</span>
            <div className="flex items-center gap-1.5 text-xs text-neutral-300">
              <Lock className="w-3.5 h-3.5 text-emerald-400" />
              <span>256-Bit SSL Encrypted Checkout</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-full hover:bg-neutral-800 transition-colors cursor-pointer"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 max-h-[85vh] overflow-y-auto">
          {/* LEFT: Checkout Form (7 cols) */}
          <form onSubmit={handleSubmitOrder} className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            {/* Express Checkout Badge */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-neutral-500 uppercase tracking-wider block text-center">
                Express Checkout Options
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  className="py-2.5 px-3 bg-[#5a31f4] hover:bg-[#4b26d8] text-white text-xs font-bold rounded-sm flex items-center justify-center transition-colors cursor-pointer"
                >
                  Shop Pay
                </button>
                <button
                  type="button"
                  className="py-2.5 px-3 bg-[#ffc439] hover:bg-[#f2b82e] text-[#003087] text-xs font-bold rounded-sm flex items-center justify-center transition-colors cursor-pointer"
                >
                  PayPal
                </button>
                <button
                  type="button"
                  className="py-2.5 px-3 bg-black hover:bg-neutral-800 text-white text-xs font-bold rounded-sm flex items-center justify-center transition-colors cursor-pointer"
                >
                  G Pay
                </button>
              </div>
              <div className="relative flex py-2 items-center">
                <div className="grow border-t border-neutral-200"></div>
                <span className="shrink mx-4 text-[11px] uppercase tracking-wider text-neutral-400 font-semibold">
                  Or credit card & shipping details
                </span>
                <div className="grow border-t border-neutral-200"></div>
              </div>
            </div>

            {/* Contact Details */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                Contact Information
              </h3>
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleInputChange}
                placeholder="Email address (for order tracking confirmation)"
                className="w-full text-sm px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-[#b20000]"
              />
            </div>

            {/* Shipping Address */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                Shipping Address
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  name="firstName"
                  required
                  value={formData.firstName}
                  onChange={handleInputChange}
                  placeholder="First name"
                  className="text-sm px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-[#b20000]"
                />
                <input
                  type="text"
                  name="lastName"
                  required
                  value={formData.lastName}
                  onChange={handleInputChange}
                  placeholder="Last name"
                  className="text-sm px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-[#b20000]"
                />
              </div>
              <input
                type="text"
                name="address"
                required
                value={formData.address}
                onChange={handleInputChange}
                placeholder="Street address"
                className="w-full text-sm px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-[#b20000]"
              />
              <input
                type="text"
                name="apartment"
                value={formData.apartment}
                onChange={handleInputChange}
                placeholder="Apartment, suite, unit (optional)"
                className="w-full text-sm px-3.5 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-[#b20000]"
              />
              <div className="grid grid-cols-3 gap-3">
                <input
                  type="text"
                  name="city"
                  required
                  value={formData.city}
                  onChange={handleInputChange}
                  placeholder="City"
                  className="text-sm px-3 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-[#b20000]"
                />
                <input
                  type="text"
                  name="state"
                  required
                  value={formData.state}
                  onChange={handleInputChange}
                  placeholder="State / Region"
                  className="text-sm px-3 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-[#b20000]"
                />
                <input
                  type="text"
                  name="postalCode"
                  required
                  value={formData.postalCode}
                  onChange={handleInputChange}
                  placeholder="Postal code"
                  className="text-sm px-3 py-2.5 border border-neutral-300 rounded-sm focus:outline-hidden focus:border-[#b20000]"
                />
              </div>
              <div className="text-xs text-neutral-500 flex items-center gap-1.5 pt-1">
                <span>Shipping Destination:</span>
                <strong className="text-neutral-800">{currentCountry.name} ({currentCountry.code})</strong>
              </div>
            </div>

            {/* SHIPPING METHOD SECTION */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800">
                  Shipping Method
                </h3>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  <Truck className="w-3 h-3 text-emerald-700" />
                  <span>Free Shipping on All Items</span>
                </span>
              </div>
              <div className="p-3 border border-emerald-300 bg-emerald-50/60 rounded-md flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-4 h-4 rounded-full border-2 border-emerald-600 bg-emerald-600 flex items-center justify-center shrink-0">
                    <div className="w-1.5 h-1.5 rounded-full bg-white" />
                  </div>
                  <div>
                    <span className="font-bold text-neutral-900 block">Worldwide Tracked Express Delivery</span>
                    <span className="text-[11px] text-neutral-600">7-12 Business Days • Free Shipping on all items</span>
                  </div>
                </div>
                <span className="font-bold text-emerald-700 text-sm">FREE</span>
              </div>
            </div>

            {/* SHIPPING PROTECTION SELECTION BOX */}
            <div 
              className={`p-4 rounded-lg border-2 transition-all cursor-pointer ${
                shippingProtection 
                  ? 'border-emerald-600 bg-emerald-50/70 shadow-sm' 
                  : 'border-neutral-200 bg-neutral-50 hover:border-neutral-300'
              }`}
              onClick={() => onToggleShippingProtection(!shippingProtection)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-full shrink-0 ${shippingProtection ? 'bg-emerald-600 text-white' : 'bg-neutral-200 text-neutral-500'}`}>
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-heading font-bold text-sm uppercase text-neutral-900">
                        Shipping Protection
                      </span>
                      <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-xs uppercase tracking-wide">
                        Recommended
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                      Protect against loss, transit damage, or theft. <strong>Any loss or damage is 100% refunded or instantly replaced</strong> by the company with zero hassle.
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="font-bold text-sm text-neutral-900 block">
                    +{currentCountry.symbol}{convertedProtection}
                  </span>
                  <div className="mt-1 flex items-center justify-end">
                    <input
                      type="checkbox"
                      checked={shippingProtection}
                      onChange={(e) => onToggleShippingProtection(e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-800 flex items-center justify-between">
                <span>Payment</span>
                <span className="text-neutral-400 font-normal">All transactions are encrypted</span>
              </h3>
              <div className="border border-neutral-300 rounded-sm p-3.5 space-y-3 bg-neutral-50/50">
                <div className="flex items-center justify-between text-xs font-semibold text-neutral-800">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-neutral-700" />
                    <span>Credit / Debit Card</span>
                  </div>
                  <div className="flex gap-1 text-[10px] text-neutral-500 font-mono">
                    <span className="bg-white px-1.5 py-0.5 border border-neutral-200 rounded-xs">VISA</span>
                    <span className="bg-white px-1.5 py-0.5 border border-neutral-200 rounded-xs">MC</span>
                    <span className="bg-white px-1.5 py-0.5 border border-neutral-200 rounded-xs">AMEX</span>
                  </div>
                </div>

                <input
                  type="text"
                  required
                  value={formData.cardNumber}
                  onChange={handleInputChange}
                  name="cardNumber"
                  placeholder="Card number"
                  className="w-full text-sm px-3 py-2 bg-white border border-neutral-300 rounded-sm focus:outline-hidden"
                />

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={formData.cardExpiry}
                    onChange={handleInputChange}
                    name="cardExpiry"
                    placeholder="Expiration (MM/YY)"
                    className="text-sm px-3 py-2 bg-white border border-neutral-300 rounded-sm focus:outline-hidden"
                  />
                  <input
                    type="text"
                    required
                    value={formData.cardCvc}
                    onChange={handleInputChange}
                    name="cardCvc"
                    placeholder="Security Code (CVC)"
                    className="text-sm px-3 py-2 bg-white border border-neutral-300 rounded-sm focus:outline-hidden"
                  />
                </div>
              </div>
            </div>

            {/* Pay Now Button */}
            <button
              type="submit"
              disabled={isProcessing}
              className="w-full py-4 bg-[#055c38] hover:bg-[#044a2d] text-white font-heading font-bold uppercase tracking-wider text-base rounded-sm shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75"
            >
              {isProcessing ? (
                <span>Processing Order...</span>
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Pay Now • {currentCountry.symbol}{convertedTotal} {currentCountry.currency}</span>
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-4 text-[11px] text-neutral-500 pt-1">
              <span>✓ 30-Day Money Back Guarantee</span>
              <span>•</span>
              <span>✓ Express Tracked Delivery</span>
            </div>
          </form>

          {/* RIGHT: Order Summary (5 cols) */}
          <div className="lg:col-span-5 bg-neutral-50 p-6 sm:p-8 border-t lg:border-t-0 lg:border-l border-neutral-200 space-y-6">
            <h3 className="font-heading text-base font-bold uppercase tracking-wider text-neutral-900 border-b border-neutral-200 pb-3">
              Order Summary ({totalQuantity} items)
            </h3>

            {/* Active Tier Savings Banner */}
            {activeTier.discountPercent > 0 && (
              <div className="bg-emerald-100/90 border border-emerald-300 rounded-md p-3 text-xs text-emerald-900 flex items-start gap-2">
                <Sparkles className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block">
                    {activeTier.badge || `Volume Discount Applied: ${activeTier.discountPercent}% OFF`}
                  </span>
                  <span className="text-emerald-800 text-[11px]">
                    You saved extra with our multiple kit tier pricing!
                  </span>
                </div>
              </div>
            )}

            {/* Cart Items List */}
            <div className="space-y-3.5 max-h-60 overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <div key={item.id} className="flex items-center gap-3 text-xs">
                  <div className="relative shrink-0">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-14 h-14 object-cover rounded-md border border-neutral-200 bg-white"
                    />
                    <span className="absolute -top-1.5 -right-1.5 bg-neutral-800 text-white w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold">
                      {item.quantity}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-semibold text-neutral-900 truncate">
                      {item.title}
                    </h4>
                    <p className="text-[11px] text-neutral-500 truncate">
                      {item.variantTitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1">
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-800 bg-emerald-100/90 border border-emerald-300 px-1.5 py-0.5 rounded-xs uppercase tracking-wide">
                        <Truck className="w-3 h-3 text-emerald-700 shrink-0" />
                        <span>Free Shipping on All Items</span>
                      </span>
                      {(item.customSheet
                        ? item.tierDiscountPercent ?? 0
                        : activeTier.discountPercent) > 0 && (
                        <span className="text-[10px] text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-xs inline-block">
                          {item.customSheet
                            ? `Bulk Discount: ${item.tierDiscountPercent}% OFF`
                            : `Tier Discount: ${activeTier.discountPercent}% OFF each`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="font-bold text-neutral-900">
                      {currentCountry.symbol}{(item.price * item.quantity * currentCountry.rate).toFixed(2)}
                    </span>
                    {item.originalPrice > item.price && (
                      <span className="text-[10px] text-neutral-400 line-through block">
                        {currentCountry.symbol}{(item.originalPrice * item.quantity * currentCountry.rate).toFixed(2)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Promo Code Form */}
            <form onSubmit={handleApplyPromo} className="flex gap-2 pt-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder="Discount code (e.g. AURA10)"
                className="flex-1 text-xs px-3 py-2 bg-white border border-neutral-300 rounded-sm focus:outline-hidden uppercase"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-neutral-900 text-white text-xs font-semibold rounded-sm hover:bg-black transition-colors"
              >
                Apply
              </button>
            </form>

            {promoApplied && (
              <div className="text-xs bg-emerald-50 text-emerald-800 p-2 rounded-sm flex items-center justify-between">
                <span>✓ 10% VIP Coupon Applied</span>
                <button
                  type="button"
                  onClick={() => setPromoApplied(false)}
                  className="text-[10px] underline font-bold"
                >
                  Remove
                </button>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="space-y-2 text-xs divide-y divide-neutral-200 border-t border-neutral-200 pt-3">
              <div className="flex justify-between pt-1 text-neutral-600">
                <span>Items Subtotal</span>
                <span className="font-semibold text-neutral-900">
                  {currentCountry.symbol}{convertedItemsTotal}
                </span>
              </div>

              <div className="flex justify-between pt-2 text-neutral-600">
                <span className="flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Express Tracked Shipping</span>
                </span>
                <span className="font-semibold text-emerald-700">FREE Worldwide</span>
              </div>

              {/* Shipping Protection Line */}
              <div className="flex justify-between pt-2">
                <span className="flex items-center gap-1.5 text-neutral-700">
                  <ShieldCheck className={`w-3.5 h-3.5 ${shippingProtection ? 'text-emerald-600' : 'text-neutral-400'}`} />
                  <span>Shipping Protection (Damage & Loss Refund)</span>
                </span>
                <span className={`font-semibold ${shippingProtection ? 'text-neutral-900' : 'text-neutral-400'}`}>
                  {shippingProtection 
                    ? `+${currentCountry.symbol}${convertedProtection}` 
                    : '$0.00 (Unprotected)'}
                </span>
              </div>

              <div className="flex justify-between pt-3 font-heading text-lg font-bold text-neutral-900">
                <span>Total Due</span>
                <span>{currentCountry.symbol}{convertedTotal} {currentCountry.currency}</span>
              </div>
            </div>

            {/* Shipping Protection Summary Note */}
            <div className="p-3 bg-white rounded-md border border-neutral-200 text-[11px] text-neutral-600 space-y-1">
              <div className="font-semibold text-neutral-800 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Loss & Damage Guarantee</span>
              </div>
              <p>
                {shippingProtection
                  ? "Your shipment is 100% protected. If lost, stolen, or damaged during shipping, AuraTint™ guarantees an immediate full refund or complimentary replacement."
                  : "Standard shipment. Upgrade with Shipping Protection above for 100% money back if your package is damaged or lost."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
