import React, { useState } from 'react';
import { Globe, ArrowRight, ShieldCheck, Check } from 'lucide-react';
import { Country, PageRoute } from '../types';
import { BRAND_LOGO_URL, BRAND_LOGO_FALLBACK_URL } from '../data/siteData';

interface FooterProps {
  onNavigate: (route: PageRoute) => void;
  onOpenCountryModal: () => void;
  currentCountry: Country;
}

export const Footer: React.FC<FooterProps> = ({
  onNavigate,
  onOpenCountryModal,
  currentCountry
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 5000);
    }
  };

  const handleNav = (route: PageRoute) => {
    onNavigate(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-[#121212] text-neutral-300 border-t border-neutral-800 pt-12 sm:pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 mb-12">
          {/* Brand Col */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <img
                src={BRAND_LOGO_URL}
                alt="AuraTint"
                className="h-14 w-auto object-contain"
                onError={(e) => {
                  const img = e.currentTarget;
                  if (img.dataset.fallbackApplied) {
                    img.onerror = null;
                    img.src = '/images/auratint_logo.svg';
                    return;
                  }
                  img.dataset.fallbackApplied = 'true';
                  img.src = BRAND_LOGO_FALLBACK_URL;
                }}
              />
              <span className="font-heading text-2xl font-bold tracking-wider text-white">
                AURA<span className="text-[#b20000]">TINT</span>
              </span>
            </div>
            <p className="text-sm text-neutral-400 leading-relaxed">
              Transform your vehicle with innovative smart PDLC tint technology. Instant on-demand privacy, glare reduction, and UV protection at the touch of a button.
            </p>
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Official 12-Month Quality Warranty</span>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4 font-heading">
              Quick Links
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => handleNav('/')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/products/smarttint-pro-instant-privacy-climate-control')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Car Smart Tint
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/products/architectural-window-tint-sheets')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Home & Office Sheets
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/pages/contact')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/cart')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  View Cart
                </button>
              </li>
            </ul>
          </div>

          {/* Policies Links */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-4 font-heading">
              Policies
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <button
                  onClick={() => handleNav('/policies/refund-policy')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Refund Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/policies/privacy-policy')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/policies/terms-of-service')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  onClick={() => handleNav('/policies/contact-information')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Contact Information
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter Subscribe */}
          <div>
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider mb-2 font-heading">
              Subscribe to our emails
            </h3>
            <p className="text-xs text-neutral-400 mb-4">
              Be the first to know about new smart tint collections, exclusive offers, and installation guides.
            </p>
            {subscribed ? (
              <div className="bg-emerald-950/80 border border-emerald-500/30 text-emerald-300 p-3 rounded-md text-xs flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Thank you for subscribing to AuraTint updates!</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <div className="relative">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    className="w-full bg-neutral-900 border border-neutral-700 text-white placeholder-neutral-500 text-sm px-4 py-2.5 pr-10 rounded-sm focus:outline-hidden focus:border-white transition-colors"
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe"
                    className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-neutral-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Bottom bar: localization, payment icons, copyright */}
        <div className="pt-8 border-t border-neutral-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Country / Currency Button */}
          <button
            type="button"
            onClick={onOpenCountryModal}
            className="flex items-center gap-2 text-xs text-neutral-400 hover:text-white py-1.5 px-3 border border-neutral-700 rounded-sm hover:border-neutral-500 transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Country/region: {currentCountry.name} ({currentCountry.currency} {currentCountry.symbol})</span>
          </button>

          {/* Payment method icons */}
          <div className="flex items-center flex-wrap justify-center gap-2">
            {['Amex', 'Apple Pay', 'Discover', 'Mastercard', 'PayPal', 'Shop Pay', 'Visa'].map((pay) => (
              <span
                key={pay}
                className="px-2 py-1 bg-neutral-900 border border-neutral-800 text-[10px] font-semibold text-neutral-400 rounded-sm tracking-tight uppercase"
              >
                {pay}
              </span>
            ))}
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 text-center text-xs text-neutral-500">
          <p>© {new Date().getFullYear()}, AuraTint Powered by Shopify</p>
        </div>
      </div>
    </footer>
  );
};
