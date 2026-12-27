import React, { useState } from 'react';
import { Star, Check, X, ArrowRight, ShieldCheck, Truck, Headphones, RotateCcw, ChevronDown, Ruler, Car } from 'lucide-react';
import { PageRoute, Country } from '../types';
import { homepageFaqs, comparisonFeatures, productData, architecturalProductData } from '../data/siteData';
import { InteractiveTintSimulator } from '../components/InteractiveTintSimulator';

interface HomePageProps {
  onNavigate: (route: PageRoute) => void;
  currentCountry: Country;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, currentCountry }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleShopNow = () => {
    onNavigate('/products/smarttint-pro-instant-privacy-climate-control');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  return (
    <div className="bg-white min-h-screen">
      {/* 1. HERO BANNER */}
      <section className="relative min-h-[580px] sm:min-h-[700px] flex items-center justify-center overflow-hidden bg-neutral-950">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <img
            src="/images/hf_20260830_232041_0ce505f8-4908-4957-a5b7-7f9fe724424a_1.png"
            alt="AuraTint Smart Window Tint in Action"
            className="w-full h-full object-cover object-center opacity-85"
          />
          {/* Subtle gradient overlay */}
          <div className="absolute inset-0 bg-linear-to-t from-black via-black/40 to-transparent" />
        </div>

        {/* Hero Content */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 text-center py-16 sm:py-24">
          {/* Rating Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-black/60 border border-white/20 backdrop-blur-md mb-6 animate-fade-in">
            <div className="flex text-emerald-400">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
              ))}
            </div>
            <span className="text-white text-xs font-medium tracking-wide">
              Excellent <strong className="text-emerald-400">4.7 stars</strong> | <strong>10,000+</strong> Customers
            </span>
          </div>

          {/* Heading */}
          <h1 className="font-heading text-4xl sm:text-6xl lg:text-7xl font-bold uppercase tracking-tight text-white leading-none mb-4 drop-shadow-md">
            Transform Your Drive With Instant Privacy
          </h1>

          {/* Subtitle */}
          <p className="text-lg sm:text-2xl font-light text-neutral-200 tracking-wide mb-8 max-w-2xl mx-auto drop-shadow-sm">
            Control Comfort and Style Instantly
          </p>

          {/* Action Button */}
          <div>
            <button
              onClick={handleShopNow}
              className="inline-flex items-center justify-center px-8 py-4 bg-[#b20000] hover:bg-[#8f0000] text-white font-heading text-base sm:text-lg font-bold uppercase tracking-widest rounded-xs shadow-xl hover:shadow-2xl transition-all transform hover:-translate-y-0.5 cursor-pointer"
              id="hero-shop-now-btn"
            >
              <span>Shop Now</span>
              <ArrowRight className="w-5 h-5 ml-2" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. HORIZONTAL SCROLLING MARQUEE TICKER */}
      <div className="bg-black text-white py-3.5 overflow-hidden border-y border-neutral-800">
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

      {/* 2B. PRODUCT LINEUP: CARS, HOMES & OFFICES */}
      <section className="py-16 sm:py-20 bg-neutral-50 border-b border-neutral-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold font-heading uppercase tracking-widest text-[#b20000] block mb-1">
                AuraTint Product Lineup
              </span>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900">
                Choose Your Tint Solution
              </h2>
            </div>
            <p className="text-sm text-neutral-600 max-w-md">
              Smart kits for vehicles alongside custom-cut window tint sheets sold by exact length and width for homes and offices.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            {/* Car Tint Card */}
            <article
              onClick={() => onNavigate('/products/smarttint-pro-instant-privacy-climate-control')}
              className="group bg-white border border-neutral-200 rounded-lg overflow-hidden flex flex-col cursor-pointer transition-shadow hover:shadow-md"
            >
              <div className="aspect-4/3 bg-neutral-100 overflow-hidden">
                <img
                  src={productData.images[0]}
                  alt="AuraTint Automotive Smart Window Tint Kit"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <Car className="w-3.5 h-3.5" />
                    <span>Automotive · Remote Kit</span>
                  </div>
                  <h3 className="font-heading text-2xl font-bold uppercase text-neutral-900 group-hover:text-[#b20000] transition-colors">
                    {productData.title}
                  </h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    Remote-controlled 5% to 60% VLT PDLC film for car windows. Save up to 35% extra with multi-kit vehicle bundles.
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
                  <div className="tabular-nums">
                    <span className="font-heading text-xl font-bold text-neutral-900">
                      {currentCountry.symbol}{(productData.price * currentCountry.rate).toFixed(2)}
                    </span>
                    <span className="text-xs text-neutral-400 line-through ml-2">
                      {currentCountry.symbol}{(productData.compareAtPrice * currentCountry.rate).toFixed(2)}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold font-heading uppercase tracking-wider text-neutral-900 group-hover:text-[#b20000] whitespace-nowrap">
                    <span>Shop Car Kit</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </article>

            {/* Architectural Home & Office Tint Sheets Card */}
            <article
              onClick={() => onNavigate('/products/architectural-window-tint-sheets')}
              className="group bg-white border border-neutral-200 rounded-lg overflow-hidden flex flex-col cursor-pointer transition-shadow hover:shadow-md"
            >
              <div className="aspect-4/3 bg-neutral-100 overflow-hidden">
                <img
                  src={architecturalProductData.images[0]}
                  alt="AuraTint Home and Office Architectural Tint Sheets"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-103"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-neutral-500">
                    <Ruler className="w-3.5 h-3.5" />
                    <span>House & Office · Sold by Length × Width</span>
                  </div>
                  <h3 className="font-heading text-2xl font-bold uppercase text-neutral-900 group-hover:text-[#b20000] transition-colors">
                    {architecturalProductData.title}
                  </h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    Custom-cut window tint sheets for living rooms, bathrooms, patio doors, and office glass walls. Choose Smart Frost, Solar Charcoal, or Silver Mirror.
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
                  <div className="tabular-nums">
                    <span className="font-heading text-xl font-bold text-neutral-900">
                      From {currentCountry.symbol}{(6.95 * currentCountry.rate).toFixed(2)}
                    </span>
                    <span className="text-xs text-neutral-500 ml-1">/ sq ft</span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold font-heading uppercase tracking-wider text-neutral-900 group-hover:text-[#b20000] whitespace-nowrap">
                    <span>Configure Size</span>
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* 3. IMAGE WITH TEXT: UPGRADE TO INSTANT COMFORT */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
          {/* Left Media */}
          <div className="relative rounded-lg overflow-hidden shadow-2xl border border-neutral-100 bg-neutral-100">
            <img
              src="/images/IMG-0112.webp"
              alt="Instant Comfort AuraTint Window"
              className="w-full h-auto object-cover hover:scale-102 transition-transform duration-500"
            />
          </div>

          {/* Right Text */}
          <div className="space-y-6">
            <div className="inline-block text-[#b20000] font-heading font-bold uppercase tracking-widest text-xs">
              Smart Technology
            </div>
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold uppercase text-neutral-900 tracking-tight leading-tight">
              Upgrade to Instant Comfort
            </h2>
            <p className="text-neutral-600 text-base sm:text-lg leading-relaxed">
              Frustrated by glare, heat, and lack of privacy? This smart film instantly transforms your car’s interior with just a tap, giving you full control.
            </p>

            {/* Bullet Points */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <span className="text-neutral-800 font-semibold text-sm sm:text-base">
                  Quick one-touch switch
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <span className="text-neutral-800 font-semibold text-sm sm:text-base">
                  Adjustable tint levels
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </div>
                <span className="text-neutral-800 font-semibold text-sm sm:text-base">
                  UV and heat protection
                </span>
              </div>
            </div>

            <div className="pt-4">
              <button
                onClick={handleShopNow}
                className="px-8 py-3.5 bg-[#b20000] hover:bg-[#8f0000] text-white font-heading font-bold uppercase tracking-wider text-sm rounded-xs shadow-md transition-all cursor-pointer"
              >
                Shop Now
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. KEY FEATURES: HOW THIS PRODUCT WILL TRANSFORM CUSTOMER'S LIFE */}
      <section className="bg-neutral-50 py-16 sm:py-24 border-y border-neutral-200/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
            <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold uppercase tracking-tight text-neutral-900">
              How This Product will Transform Customer's Life
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-white p-8 rounded-lg border border-neutral-200/80 shadow-xs hover:shadow-md transition-shadow">
              <div className="text-xs font-bold font-heading text-[#b20000] uppercase tracking-widest mb-2">
                First Benefit
              </div>
              <h3 className="font-heading text-2xl font-bold uppercase text-neutral-900 mb-3">
                Instant Privacy
              </h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                Switch from clear to dark with a tap for privacy on demand.
              </p>
            </div>

            {/* Card 2 */}
            <div className="bg-white p-8 rounded-lg border border-neutral-200/80 shadow-xs hover:shadow-md transition-shadow">
              <div className="text-xs font-bold font-heading text-[#b20000] uppercase tracking-widest mb-2">
                Second Benefit
              </div>
              <h3 className="font-heading text-2xl font-bold uppercase text-neutral-900 mb-3">
                Customizable Tint
              </h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                Adjust shades from 5% to 60% VLT to suit your needs.
              </p>
            </div>

            {/* Card 3 */}
            <div className="bg-white p-8 rounded-lg border border-neutral-200/80 shadow-xs hover:shadow-md transition-shadow">
              <div className="text-xs font-bold font-heading text-[#b20000] uppercase tracking-widest mb-2">
                Third Benefit
              </div>
              <h3 className="font-heading text-2xl font-bold uppercase text-neutral-900 mb-3">
                Enhanced Protection
              </h3>
              <p className="text-neutral-600 text-sm leading-relaxed">
                Blocks 99% of UV rays and reduces infrared heat.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE PDLC SIMULATOR */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <InteractiveTintSimulator />
      </section>

      {/* 6. WHY WE LEAD IN SMART TINT */}
      <section className="py-16 sm:py-20 text-center max-w-4xl mx-auto px-4 sm:px-6">
        <h2 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold uppercase text-neutral-900 tracking-tight mb-4">
          Why We Lead in Smart Tint
        </h2>
        <p className="text-neutral-600 text-base sm:text-lg leading-relaxed max-w-2xl mx-auto mb-8">
          Our electronic window tint film offers exclusive, advanced technology that provides instant control, superior clarity, and customizable shading—delivering unmatched convenience, protection, and style for your vehicle.
        </p>
        <button
          onClick={handleShopNow}
          className="px-8 py-3.5 bg-[#b20000] hover:bg-[#8f0000] text-white font-heading font-bold uppercase tracking-wider text-sm rounded-xs shadow-md transition-all cursor-pointer"
        >
          Shop Now
        </button>
      </section>

      {/* 7. COMPARISON TABLE */}
      <section className="py-16 bg-neutral-50 border-y border-neutral-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 mb-2">
              Why We're the Better Choice
            </h2>
            <p className="text-neutral-500 text-sm">
              See how AuraTint outperforms traditional static window films.
            </p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 shadow-xs overflow-hidden">
            <div className="grid grid-cols-3 bg-neutral-900 text-white p-4 font-heading font-bold uppercase text-xs sm:text-sm tracking-wider">
              <div>Features</div>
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
                      <X className="w-4 h-4 stroke-[2.5]" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="text-center mt-8">
            <button
              onClick={handleShopNow}
              className="px-8 py-3.5 bg-[#b20000] hover:bg-[#8f0000] text-white font-heading font-bold uppercase tracking-wider text-sm rounded-xs shadow-md transition-all cursor-pointer"
            >
              Shop Now
            </button>
          </div>
        </div>
      </section>

      {/* 8. FREQUENTLY ASKED QUESTIONS */}
      <section className="py-16 sm:py-24 max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-12">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase text-neutral-900 tracking-tight mb-2">
            Frequently Asked Questions
          </h2>
          <p className="text-neutral-500 text-sm">
            Find quick answers to the most common questions about our product.
          </p>
        </div>

        <div className="space-y-4">
          {homepageFaqs.map((faq, idx) => (
            <div
              key={faq.number}
              className="border border-neutral-200 rounded-lg overflow-hidden transition-colors"
            >
              <button
                onClick={() => toggleFaq(idx)}
                className="w-full flex items-center justify-between p-5 text-left bg-white hover:bg-neutral-50 transition-colors cursor-pointer"
              >
                <span className="font-heading text-base sm:text-lg font-bold text-neutral-900 uppercase">
                  {faq.number} {faq.question}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-neutral-500 transition-transform duration-200 ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openFaq === idx && (
                <div className="p-5 pt-0 bg-white text-neutral-600 text-sm leading-relaxed border-t border-neutral-100">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 9. FEATURE ICONS: BENEFITS YOU'LL LOVE */}
      <section className="bg-neutral-900 text-white py-12 border-t border-neutral-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <div className="flex flex-col items-center p-4">
              <div className="w-12 h-12 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-3">
                <Truck className="w-6 h-6" />
              </div>
              <h4 className="font-heading text-sm font-bold uppercase tracking-wider">
                Worldwide Shipping
              </h4>
              <p className="text-xs text-neutral-400 mt-1">Free express tracked delivery</p>
            </div>

            <div className="flex flex-col items-center p-4">
              <div className="w-12 h-12 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-3">
                <Headphones className="w-6 h-6" />
              </div>
              <h4 className="font-heading text-sm font-bold uppercase tracking-wider">
                24/7 Support
              </h4>
              <p className="text-xs text-neutral-400 mt-1">Dedicated automotive experts</p>
            </div>

            <div className="flex flex-col items-center p-4">
              <div className="w-12 h-12 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-3">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h4 className="font-heading text-sm font-bold uppercase tracking-wider">
                Verified Quality Only
              </h4>
              <p className="text-xs text-neutral-400 mt-1">OEM grade smart PDLC film</p>
            </div>

            <div className="flex flex-col items-center p-4">
              <div className="w-12 h-12 rounded-full bg-emerald-950/60 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mb-3">
                <RotateCcw className="w-6 h-6" />
              </div>
              <h4 className="font-heading text-sm font-bold uppercase tracking-wider">
                Hassle-Free Returns
              </h4>
              <p className="text-xs text-neutral-400 mt-1">Zero friction guarantee</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
