import React, { useState, useEffect } from 'react';
import { 
  Star, Check, ChevronDown, Shield, Truck, Zap, ShoppingBag, 
  ArrowRight, CheckCircle2, ChevronRight, ChevronLeft, ShieldCheck, 
  HelpCircle, UserCheck, ThumbsUp, Send, Sparkles
} from 'lucide-react';
import { PageRoute, Country } from '../types';
import { 
  productData, comparisonFeatures, pricingTiers, 
  getTierForQuantity, getTieredUnitPrice, SHIPPING_PROTECTION_PRICE 
} from '../data/siteData';


interface ProductPageProps {
  onAddToCart: (quantity: number, customUnitPrice?: number) => void;
  onNavigate: (route: PageRoute) => void;
  currentCountry: Country;
  shippingProtection: boolean;
  onToggleShippingProtection: (enabled: boolean) => void;
}

export const ProductPage: React.FC<ProductPageProps> = ({
  onAddToCart,
  onNavigate,
  currentCountry,
  shippingProtection,
  onToggleShippingProtection
}) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  // Accordions
  const [openDescription, setOpenDescription] = useState(true);
  const [openCommonQuestions, setOpenCommonQuestions] = useState(false);
  const [openShipping, setOpenShipping] = useState(false);

  // Product FAQ
  const [openProductFaq, setOpenProductFaq] = useState<number | null>(null);

  // Contact form submission state
  const [contactSubmitted, setContactSubmitted] = useState(false);
  const [contactForm, setContactForm] = useState({ name: '', email: '', phone: '', comment: '' });
  const [isSendingContact, setIsSendingContact] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  // Monitor scroll for Sticky ATC Bar
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setShowStickyBar(scrollY > 600);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const activeTier = getTierForQuantity(quantity);
  const unitPrice = getTieredUnitPrice(productData.price, quantity);
  const itemsSubtotalRaw = unitPrice * quantity;
  const compareSubtotalRaw = productData.compareAtPrice * quantity;

  const priceDisplay = (unitPrice * currentCountry.rate).toFixed(2);
  const comparePriceDisplay = (productData.compareAtPrice * currentCountry.rate).toFixed(2);
  const itemsOnlySubtotalDisplay = (itemsSubtotalRaw * currentCountry.rate).toFixed(2);

  const handleAddToCartClick = () => {
    setIsAdded(true);
    onAddToCart(quantity, unitPrice);
    setTimeout(() => {
      setIsAdded(false);
    }, 2000);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactError(null);
    setIsSendingContact(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'fitment',
          name: contactForm.name.trim(),
          email: contactForm.email.trim(),
          vehicle: contactForm.phone.trim(),
          message: contactForm.comment.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setContactError(data.error || 'Unable to send your message. Please try again.');
        return;
      }
      setContactSubmitted(true);
      setContactForm({ name: '', email: '', phone: '', comment: '' });
    } catch {
      setContactError('Network error while sending your message. Please try again.');
    } finally {
      setIsSendingContact(false);
    }
  };

  return (
    <div className="bg-white min-h-screen text-[#121212]">
      {/* 1. MAIN PRODUCT SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          
          {/* LEFT: MEDIA GALLERY (col-span-7) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Main Stage Image */}
            <div className="relative aspect-4/3 sm:aspect-16/11 bg-neutral-100 rounded-lg overflow-hidden border border-neutral-200/80 shadow-xs">
              <img
                src={productData.images[selectedImageIndex]}
                alt={`${productData.title} - view ${selectedImageIndex + 1}`}
                className="w-full h-full object-cover transition-all duration-300"
              />

              {/* Navigation arrows */}
              <button
                type="button"
                onClick={() => setSelectedImageIndex(prev => (prev === 0 ? productData.images.length - 1 : prev - 1))}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-neutral-800 flex items-center justify-center shadow-md transition-all cursor-pointer"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedImageIndex(prev => (prev === productData.images.length - 1 ? 0 : prev + 1))}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-neutral-800 flex items-center justify-center shadow-md transition-all cursor-pointer"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              {/* Image counter pill */}
              <div className="absolute bottom-3 right-3 px-2.5 py-1 bg-black/70 backdrop-blur-xs text-white text-xs rounded-full">
                {selectedImageIndex + 1} / {productData.images.length}
              </div>
            </div>

            {/* Thumbnails row */}
            <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
              {productData.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative w-20 h-20 sm:w-24 sm:h-24 rounded-md overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                    selectedImageIndex === idx
                      ? 'border-[#b20000] ring-1 ring-[#b20000]'
                      : 'border-neutral-200 hover:border-neutral-400 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`Thumbnail ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT: BUY BOX & PRODUCT DETAILS (col-span-5) */}
          <div className="lg:col-span-5 space-y-5" id="product-buy-box">
            {/* Rating / Buyers social proof */}
            <div className="flex items-center gap-2">
              <div className="flex text-amber-400">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <span className="text-xs font-semibold text-neutral-800">
                {productData.buyersCount}
              </span>
            </div>

            {/* Product Title */}
            <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 leading-tight">
              {productData.title}
            </h1>

            {/* Pricing block */}
            <div className="flex items-center gap-3 py-1">
              <span className="font-heading text-3xl sm:text-4xl font-bold text-[#121212]">
                {currentCountry.symbol}{priceDisplay}
              </span>
              <span className="font-heading text-lg sm:text-xl text-neutral-400 line-through">
                {currentCountry.symbol}{comparePriceDisplay}
              </span>
              <span className="bg-[#ac0000] text-white text-xs font-bold font-heading uppercase px-2 py-0.5 rounded-xs tracking-wider">
                SAVE 55%
              </span>
            </div>

            {/* 5 FREE BONUSES LIST */}
            <div className="border border-emerald-200/80 bg-emerald-50/50 rounded-lg p-3.5 space-y-2">
              <div className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Included Free With Today's Order:</span>
              </div>
              <div className="space-y-1.5">
                {productData.bonuses.map((bonus, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs text-emerald-950 font-medium">
                    <div className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                      <span>{bonus.title}</span>
                    </div>
                    <span className="text-emerald-700 font-bold bg-emerald-100/80 px-1.5 py-0.2 rounded-xs text-[11px]">
                      {bonus.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* MULTIPLE QUANTITY BUNDLE TIERS */}
            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 font-heading">
                  Select Quantity Bundle:
                </span>
                <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  ⚡ Tier Discounts Applied Automatically
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {pricingTiers.map((tier) => {
                  const isSelected = quantity === tier.quantity;
                  const tierUnit = getTieredUnitPrice(productData.price, tier.quantity);
                  const tierTotal = tierUnit * tier.quantity;
                  const tierCompareTotal = productData.compareAtPrice * tier.quantity;
                  const tierFormattedUnit = (tierUnit * currentCountry.rate).toFixed(2);
                  const tierFormattedTotal = (tierTotal * currentCountry.rate).toFixed(2);
                  const tierFormattedCompare = (tierCompareTotal * currentCountry.rate).toFixed(2);

                  return (
                    <div
                      key={tier.id}
                      onClick={() => setQuantity(tier.quantity)}
                      className={`relative p-3.5 rounded-md border-2 transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#b20000] bg-red-50/20 shadow-xs ring-1 ring-[#b20000]/40'
                          : 'border-neutral-200 bg-white hover:border-neutral-300 hover:bg-neutral-50/50'
                      }`}
                    >
                      {/* Badge */}
                      {tier.badge && (
                        <div className="absolute -top-2.5 right-3">
                          <span className={`text-[10px] font-bold font-heading uppercase px-2 py-0.5 rounded-xs tracking-wider shadow-xs ${
                            tier.isPopular 
                              ? 'bg-[#b20000] text-white' 
                              : tier.discountPercent > 0 
                              ? 'bg-emerald-700 text-white' 
                              : 'bg-neutral-800 text-white'
                          }`}>
                            {tier.badge}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {/* Radio Circle */}
                          <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            isSelected ? 'border-[#b20000] bg-[#b20000]' : 'border-neutral-300 bg-white'
                          }`}>
                            {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                          </div>

                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-heading font-bold text-sm sm:text-base text-neutral-900 uppercase">
                                {tier.title}
                              </h4>
                              {tier.discountPercent > 0 && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-1.5 py-0.2 rounded-xs">
                                  {tier.discountPercent}% EXTRA OFF
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-neutral-500">
                              {tier.subtitle} • {currentCountry.symbol}{tierFormattedUnit} each
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="flex items-baseline justify-end gap-1.5">
                            <span className="font-heading font-bold text-base sm:text-lg text-neutral-900">
                              {currentCountry.symbol}{tierFormattedTotal}
                            </span>
                            <span className="text-xs text-neutral-400 line-through">
                              {currentCountry.symbol}{tierFormattedCompare}
                            </span>
                          </div>
                          <span className="text-[11px] font-bold text-emerald-700 block">
                            {tier.savingsText}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* CUSTOM QUANTITY STEPPER & ADD TO CART */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-700">
                <div className="flex items-center gap-1.5">
                  <span>Quantity:</span>
                  {activeTier.discountPercent > 0 && (
                    <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded-xs">
                      {activeTier.discountPercent}% Tier Savings Active
                    </span>
                  )}
                </div>
                <span>
                  Items Total: <strong className="text-neutral-900 text-sm">{currentCountry.symbol}{itemsOnlySubtotalDisplay} {currentCountry.currency}</strong>
                </span>
              </div>

              <div className="flex items-center gap-3">
                {/* Stepper */}
                <div className="flex items-center border border-neutral-300 rounded-sm bg-white overflow-hidden h-12">
                  <button
                    type="button"
                    onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                    className="w-10 h-full flex items-center justify-center text-neutral-600 hover:bg-neutral-100 transition-colors text-lg font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-12 text-center font-bold text-neutral-900 text-sm">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(prev => prev + 1)}
                    className="w-10 h-full flex items-center justify-center text-neutral-600 hover:bg-neutral-100 transition-colors text-lg font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>

                {/* ADD TO CART BUTTON */}
                <button
                  type="button"
                  id="product-add-to-cart-btn"
                  onClick={handleAddToCartClick}
                  className={`flex-1 h-12 font-heading font-bold uppercase tracking-widest text-base rounded-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                    isAdded 
                      ? 'bg-emerald-700 text-white' 
                      : 'bg-[#055c38] hover:bg-[#044a2d] text-white'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-5 h-5 stroke-[3]" />
                      <span>Added ✓</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-5 h-5" />
                      <span>Add to cart • {currentCountry.symbol}{itemsOnlySubtotalDisplay}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* SHIPPING PROTECTION SELECTION BOX ($10 EXTRA) */}
            <div 
              className={`p-3.5 rounded-lg border-2 transition-all cursor-pointer ${
                shippingProtection 
                  ? 'border-emerald-600 bg-emerald-50/70 shadow-xs' 
                  : 'border-neutral-200 bg-neutral-50/80 hover:border-neutral-300'
              }`}
              onClick={() => onToggleShippingProtection(!shippingProtection)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div className={`p-1.5 rounded-full shrink-0 mt-0.5 ${shippingProtection ? 'bg-emerald-600 text-white' : 'bg-neutral-200 text-neutral-500'}`}>
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-heading font-bold text-xs uppercase text-neutral-900 tracking-wide">
                        Shipping Protection
                      </span>
                      <span className="bg-emerald-600 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-xs uppercase">
                        Recommended
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-600 mt-1 leading-snug">
                      <strong>$10 extra for shipping protection</strong> so any loss or damages is refunded by the company. 100% full money back or instant replacement guaranteed.
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-xs text-neutral-900 block">
                    +{currentCountry.symbol}{(SHIPPING_PROTECTION_PRICE * currentCountry.rate).toFixed(2)}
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

            {/* Social Proof: Sarah and 438 people purchased */}
            <div className="text-center py-1">
              <span className="text-xs text-neutral-600 font-medium bg-neutral-100 px-3 py-1.5 rounded-full inline-block">
                🔥 Sarah and 438 people purchased in the last 24 hours
              </span>
            </div>

            {/* Payment Method Badges */}
            <div className="flex items-center justify-center gap-2 pt-1 border-t border-neutral-100">
              {['American Express', 'Mastercard', 'PayPal', 'Shop Pay', 'Visa'].map((badge) => (
                <span
                  key={badge}
                  className="px-2 py-1 bg-neutral-50 border border-neutral-200 text-[10px] font-semibold text-neutral-600 rounded-sm uppercase tracking-tight"
                >
                  {badge}
                </span>
              ))}
            </div>

            {/* Safe Payment / Free Shipping / Fast Delivery Row */}
            <div className="grid grid-cols-3 gap-2 text-center text-xs text-neutral-600 border-y border-neutral-100 py-3">
              <div className="flex flex-col items-center gap-1">
                <Shield className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-[11px]">Safe Payment</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Truck className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-[11px]">Worldwide Shipping</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Zap className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-[11px]">Fast Delivery</span>
              </div>
            </div>

            {/* ACCORDION 1: DESCRIPTION */}
            <div className="border-b border-neutral-200 pt-1">
              <button
                type="button"
                onClick={() => setOpenDescription(!openDescription)}
                className="w-full flex items-center justify-between py-3 text-left font-heading font-bold uppercase text-sm text-neutral-900 cursor-pointer"
              >
                <span>Description</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${openDescription ? 'rotate-180' : ''}`} />
              </button>
              {openDescription && (
                <div className="pb-4 text-xs sm:text-sm text-neutral-600 space-y-2 leading-relaxed">
                  <p>{productData.description}</p>
                  <ul className="space-y-1.5 pt-2">
                    {productData.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="text-[#b20000] font-bold">•</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* ACCORDION 2: MOST COMMON QUESTIONS */}
            <div className="border-b border-neutral-200">
              <button
                type="button"
                onClick={() => setOpenCommonQuestions(!openCommonQuestions)}
                className="w-full flex items-center justify-between py-3 text-left font-heading font-bold uppercase text-sm text-neutral-900 cursor-pointer"
              >
                <span>Most Common Questions</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${openCommonQuestions ? 'rotate-180' : ''}`} />
              </button>
              {openCommonQuestions && (
                <div className="pb-4 text-xs sm:text-sm text-neutral-600 space-y-3 leading-relaxed">
                  <div>
                    <strong className="text-neutral-900 block">Question 1: How does the electronic tint switch from clear to dark?</strong>
                    <span>Answer 1: The tint uses advanced PDLC smart film technology, allowing you to change transparency instantly with a remote control. Simply press a button to toggle between clear and dark states.</span>
                  </div>
                  <div>
                    <strong className="text-neutral-900 block">Question 2: Is the electronic tint easy to install on my vehicle?</strong>
                    <span>Answer 2: Yes, installation is straightforward. Simply peel, position the film on your glass, connect to your vehicle's 12V system, and you're set.</span>
                  </div>
                  <div>
                    <strong className="text-neutral-900 block">Question 3: How durable and long-lasting is this tint?</strong>
                    <span>Answer 3: Made from high-grade PDLC film, it will not bubble, peel, or fade. Built to withstand UV exposure and temperature changes.</span>
                  </div>
                </div>
              )}
            </div>

            {/* ACCORDION 3: PROCESSING & SHIPPING */}
            <div className="border-b border-neutral-200">
              <button
                type="button"
                onClick={() => setOpenShipping(!openShipping)}
                className="w-full flex items-center justify-between py-3 text-left font-heading font-bold uppercase text-sm text-neutral-900 cursor-pointer"
              >
                <span>Processing & Shipping</span>
                <ChevronDown className={`w-4 h-4 transition-transform ${openShipping ? 'rotate-180' : ''}`} />
              </button>
              {openShipping && (
                <div className="pb-4 text-xs sm:text-sm text-neutral-600 space-y-2 leading-relaxed">
                  <p>
                    We offer <strong>Worldwide Shipping</strong> on all orders!
                  </p>
                  <p>
                    Please allow <strong>1-3 Business Days</strong> for processing and packaging. After dispatch, the estimated Arrival Time is <strong>7-12 Business Days</strong> with full tracking provided.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. HORIZONTAL MARQUEE */}
      <div className="bg-black text-white py-3 overflow-hidden border-y border-neutral-800">
        <div className="flex whitespace-nowrap animate-marquee">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex items-center space-x-8 text-xs sm:text-sm font-heading font-semibold uppercase tracking-widest px-4">
              <span>Instant Privacy</span>
              <span className="text-[#b20000]">•</span>
              <span>Comfort in a Tap</span>
              <span className="text-[#b20000]">•</span>
              <span>UV & Heat Shield</span>
              <span className="text-[#b20000]">•</span>
              <span>Effortless Control</span>
              <span className="text-[#b20000]">•</span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. IMAGE WITH TEXT: SIMPLE AND EASY TO INSTALL */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              <span className="bg-red-50 text-[#b20000] border border-red-200 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs">
                SIMPLE AND EASY TO INSTALL
              </span>
              <span className="bg-neutral-100 text-neutral-700 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs">
                INSTALLMENT EQUIPMENTS INCLUDED
              </span>
              <span className="bg-neutral-100 text-neutral-700 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs">
                NO CAR MOD EXPERIENCE NEEDED
              </span>
            </div>

            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 leading-tight">
              Instant Privacy and Comfort Control
            </h2>

            <p className="text-neutral-600 text-base leading-relaxed">
              Struggling with heat, glare, and lack of privacy in your vehicle? This smart film instantly transforms your car’s interior with just a tap, giving you full control over your environment.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <span className="font-semibold text-neutral-800 text-sm">One-touch remote transition</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <span className="font-semibold text-neutral-800 text-sm">99% UV and high infrared heat block</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <span className="font-semibold text-neutral-800 text-sm">Compatible with all standard 12V vehicle systems</span>
              </div>
            </div>

            <div className="pt-4">
              <button
                onClick={() => {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="px-8 py-3.5 bg-[#b20000] hover:bg-[#8f0000] text-white font-heading font-bold uppercase tracking-wider text-sm rounded-xs shadow-md transition-all cursor-pointer"
              >
                Shop Now
              </button>
            </div>
          </div>

          <div className="rounded-lg overflow-hidden border border-neutral-200 shadow-xl">
            <img
              src="/images/hf_20260830_235754_985a1ed8-3dd4-412c-b67c-539d7bd1b947_1.png"
              alt="Installation demonstration"
              className="w-full h-auto object-cover"
            />
          </div>
        </div>
      </section>

      {/* 4. WHY CUSTOMERS TRUST OUR SMART TECH (Stats) */}
      <section className="bg-neutral-50 py-16 border-y border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900">
              Why Customers Trust Our Smart Tech
            </h2>
            <p className="text-neutral-500 text-sm mt-2">
              Delivering quality and consistency that customers rely on every day.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-lg border border-neutral-200 text-center shadow-xs">
              <div className="font-heading text-5xl font-bold text-[#b20000] mb-2">92%</div>
              <h4 className="font-heading text-lg font-bold uppercase text-neutral-900 mb-1">
                Enhanced Privacy Experience
              </h4>
              <p className="text-xs text-neutral-500">
                Drivers reported feeling significantly more secure and private inside their vehicles.
              </p>
            </div>

            <div className="bg-white p-8 rounded-lg border border-neutral-200 text-center shadow-xs">
              <div className="font-heading text-5xl font-bold text-[#b20000] mb-2">87%</div>
              <h4 className="font-heading text-lg font-bold uppercase text-neutral-900 mb-1">
                Significant Interior Comfort
              </h4>
              <p className="text-xs text-neutral-500">
                Noticeable reduction in sun glare and cabin temperature during summer driving.
              </p>
            </div>

            <div className="bg-white p-8 rounded-lg border border-neutral-200 text-center shadow-xs">
              <div className="font-heading text-5xl font-bold text-[#b20000] mb-2">94%</div>
              <h4 className="font-heading text-lg font-bold uppercase text-neutral-900 mb-1">
                Reliable UV and Heat Blocking
              </h4>
              <p className="text-xs text-neutral-500">
                Protection for leather upholstery, dashboards, and passengers against harmful rays.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. 3-STEP INSTALLATION GUIDE */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900">
            Installation Is Straightforward
          </h2>
          <p className="text-neutral-500 text-sm mt-2">
            No complex modifications or special tools required.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="relative p-6 bg-white border border-neutral-200 rounded-lg space-y-3">
            <div className="w-10 h-10 rounded-full bg-[#b20000] text-white font-heading font-bold flex items-center justify-center text-lg">
              1
            </div>
            <h3 className="font-heading text-xl font-bold uppercase text-neutral-900">
              Peel & Position
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Clean your car glass thoroughly, peel off the protective backing, and align the smart film evenly across the inside of the window.
            </p>
          </div>

          <div className="relative p-6 bg-white border border-neutral-200 rounded-lg space-y-3">
            <div className="w-10 h-10 rounded-full bg-[#b20000] text-white font-heading font-bold flex items-center justify-center text-lg">
              2
            </div>
            <h3 className="font-heading text-xl font-bold uppercase text-neutral-900">
              Press Into Place
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Use the included window tint scraper to press out air bubbles and ensure firm, bubble-free adhesion against the glass.
            </p>
          </div>

          <div className="relative p-6 bg-white border border-neutral-200 rounded-lg space-y-3">
            <div className="w-10 h-10 rounded-full bg-[#b20000] text-white font-heading font-bold flex items-center justify-center text-lg">
              3
            </div>
            <h3 className="font-heading text-xl font-bold uppercase text-neutral-900">
              Connect & Control
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Connect the discreet wiring to your 12V power supply or fuse box, and start toggling shades immediately with the wireless remote.
            </p>
          </div>
        </div>
      </section>

      {/* 6. COMPARISON TABLE */}
      <section className="py-16 bg-neutral-50 border-y border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 mb-2">
              Why We're the Better Choice
            </h2>
            <p className="text-neutral-500 text-sm">
              AuraTint vs Ordinary Window Films
            </p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 shadow-xs overflow-hidden">
            <div className="grid grid-cols-3 bg-neutral-900 text-white p-4 font-heading font-bold uppercase text-xs sm:text-sm tracking-wider">
              <div>Feature</div>
              <div className="text-center text-[#b20000]">AuraTint</div>
              <div className="text-center text-neutral-400">Others</div>
            </div>

            <div className="divide-y divide-neutral-100">
              {comparisonFeatures.map((feat) => (
                <div key={feat.name} className="grid grid-cols-3 p-4 items-center text-xs sm:text-sm">
                  <div className="font-medium text-neutral-900">{feat.name}</div>
                  <div className="flex justify-center">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </div>
                  </div>
                  <div className="flex justify-center">
                    <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                      <span className="font-bold text-xs">✕</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. CUSTOMER REVIEWS SECTION */}
      <section className="py-16 sm:py-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 mb-2">
            Customer Reviews
          </h2>
          <div className="flex items-center justify-center gap-2 mt-2">
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-5 h-5 fill-amber-400 text-amber-400" />
              ))}
            </div>
            <span className="text-neutral-700 font-bold text-base">4.7 out of 5</span>
            <span className="text-neutral-400 text-sm">Based on 50 reviews</span>
          </div>
        </div>

        {/* Reviews Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {productData.reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white p-6 rounded-lg border border-neutral-200 shadow-xs space-y-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex text-amber-400">
                    {[...Array(rev.rating)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs text-neutral-400">{rev.date}</span>
                </div>

                <div className="flex items-center gap-2 mb-2">
                  <span className="font-bold text-sm text-neutral-900">{rev.author}</span>
                  {rev.verified && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <UserCheck className="w-3 h-3" />
                      <span>Verified Buyer</span>
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed italic">
                  "{rev.content}"
                </p>
              </div>

              <div className="text-[11px] text-neutral-400 pt-2 border-t border-neutral-100 flex items-center justify-between">
                <span>Purchased: {rev.productName}</span>
                <span className="flex items-center gap-1 text-neutral-500">
                  <ThumbsUp className="w-3 h-3" /> Helpful
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8. PRODUCT FAQS SECTION */}
      <section className="py-16 bg-neutral-50 border-t border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 mb-2">
              Frequently Asked Questions
            </h2>
            <p className="text-neutral-500 text-sm">
              Answers to technical, fitment, and warranty questions.
            </p>
          </div>

          <div className="space-y-3">
            {productData.faqs.map((faq, idx) => (
              <div key={idx} className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenProductFaq(openProductFaq === idx ? null : idx)}
                  className="w-full flex items-center justify-between p-5 text-left font-heading font-bold text-sm sm:text-base uppercase text-neutral-900 hover:bg-neutral-50 transition-colors cursor-pointer"
                >
                  <span>{faq.question}</span>
                  <ChevronDown className={`w-5 h-5 text-neutral-500 transition-transform ${openProductFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openProductFaq === idx && (
                  <div className="p-5 pt-0 text-sm text-neutral-600 leading-relaxed border-t border-neutral-100">
                    {faq.answer}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 9. EMBEDDED CONTACT FORM */}
      <section className="py-16 max-w-3xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-8">
          <h3 className="font-heading text-2xl sm:text-3xl font-bold uppercase tracking-tight text-neutral-900 mb-2">
            Have Questions About Fitment?
          </h3>
          <p className="text-neutral-500 text-sm">
            Send us a message and our technical team will respond within 24 hours.
          </p>
        </div>

        {contactSubmitted ? (
          <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-lg text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h4 className="font-heading text-lg font-bold text-emerald-900 uppercase">Message Sent!</h4>
            <p className="text-xs text-emerald-700">Thank you for reaching out. Your fitment inquiry has been sent to auratint.com@gmail.com and our team will get back to you shortly.</p>
          </div>
        ) : (
          <form onSubmit={handleContactSubmit} className="space-y-4 bg-white p-6 sm:p-8 rounded-lg border border-neutral-200 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 uppercase mb-1">Name</label>
                <input
                  type="text"
                  required
                  value={contactForm.name}
                  onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                  placeholder="Your Name"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700 uppercase mb-1">Email *</label>
                <input
                  type="email"
                  required
                  value={contactForm.email}
                  onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 uppercase mb-1">Vehicle Make & Model</label>
              <input
                type="text"
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                placeholder="e.g. 2024 Tesla Model 3 / BMW M4"
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 uppercase mb-1">Question / Comment</label>
              <textarea
                rows={4}
                required
                value={contactForm.comment}
                onChange={(e) => setContactForm({ ...contactForm, comment: e.target.value })}
                placeholder="Ask about installation, window sizing, or bulk orders..."
                className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-sm focus:outline-hidden focus:border-black"
              />
            </div>

            {contactError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-sm text-xs text-red-800">
                {contactError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSendingContact}
              className="w-full py-3.5 bg-[#121212] hover:bg-neutral-800 disabled:bg-neutral-400 text-white font-heading font-semibold uppercase tracking-wider text-sm rounded-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{isSendingContact ? 'Sending...' : 'Send Message'}</span>
            </button>
          </form>
        )}
      </section>



      {/* 10. STICKY ADD TO CART BAR (FLOATING AT BOTTOM ON SCROLL) */}
      {showStickyBar && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200 shadow-2xl py-3 px-4 sm:px-6 transition-all duration-300 animate-in slide-in-from-bottom">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={productData.images[0]}
                alt={productData.title}
                className="w-12 h-12 rounded object-cover border border-neutral-200 shrink-0 hidden sm:block"
              />
              <div>
                <h4 className="font-heading font-bold text-sm sm:text-base text-neutral-900 uppercase leading-tight line-clamp-1">
                  {productData.title}
                </h4>
                <div className="flex items-center gap-2">
                  <span className="font-heading font-bold text-sm text-neutral-900">
                    {currentCountry.symbol}{priceDisplay}
                  </span>
                  <span className="text-xs text-neutral-400 line-through">
                    {currentCountry.symbol}{comparePriceDisplay}
                  </span>
                  <span className="text-[10px] font-bold text-white bg-[#ac0000] px-1.5 rounded-xs">
                    SAVE 55%
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleAddToCartClick}
                className={`py-3 px-6 sm:px-8 font-heading font-bold uppercase tracking-wider text-sm rounded-xs shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                  isAdded ? 'bg-emerald-700 text-white' : 'bg-[#055c38] hover:bg-[#044a2d] text-white'
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="w-4 h-4 stroke-[3]" />
                    <span>Added ✓</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to cart</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
