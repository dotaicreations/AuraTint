import React, { useState } from 'react';
import { Globe, ArrowRight, ShieldCheck, Check } from 'lucide-react';
import { Country, PageRoute } from '../types';
import { BRAND_LOGO_URL, BRAND_LOGO_FALLBACK_URL, SOCIAL_LINKS } from '../data/siteData';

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
            <div className="flex items-center gap-3 pt-1">
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AuraTint on Facebook"
                className="w-9 h-9 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-400 hover:text-white hover:border-[#1877F2] hover:bg-[#1877F2] transition-all"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971H15.83c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="AuraTint on Instagram"
                className="w-9 h-9 rounded-full bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-400 hover:text-white hover:border-[#E1306C] hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] transition-all"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>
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
                  onClick={() => handleNav('/track')}
                  className="text-neutral-400 hover:text-white transition-colors cursor-pointer"
                >
                  Track Order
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
        <div className="mt-8 text-center text-xs text-neutral-500 flex items-center justify-center gap-3 flex-wrap">
          <p>© {new Date().getFullYear()}, AuraTint Powered by Shopify</p>
          <span className="text-neutral-700">•</span>
          <button
            type="button"
            onClick={() => handleNav('/admin')}
            className="text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
          >
            Admin
          </button>
        </div>
      </div>
    </footer>
  );
};
