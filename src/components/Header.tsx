import React, { useState } from 'react';
import { ShoppingBag, Search, Globe, Menu, X, ChevronDown, ShieldCheck } from 'lucide-react';
import { Country, PageRoute } from '../types';
import { BRAND_LOGO_URL, BRAND_LOGO_FALLBACK_URL } from '../data/siteData';

interface HeaderProps {
  currentRoute: PageRoute;
  onNavigate: (route: PageRoute) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenCountryModal: () => void;
  onOpenSearchModal: () => void;
  currentCountry: Country;
}

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  onNavigate,
  cartCount,
  onOpenCart,
  onOpenCountryModal,
  onOpenSearchModal,
  currentCountry
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (route: PageRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-neutral-100 shadow-xs">
      {/* Top Announcement Bar */}
      <div 
        id="announcement-bar" 
        className="bg-black text-white text-[11px] sm:text-xs font-semibold tracking-wider py-2 px-4 text-center uppercase"
      >
        <span className="inline-block">
          WORLDWIDE SHIPPING | OVER 20% OFF YOUR FIRST ORDER
        </span>
      </div>

      {/* Main Header Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20">
          {/* Mobile menu button */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              id="mobile-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 -ml-2 text-neutral-800 hover:text-black focus:outline-hidden"
              aria-label="Open menu"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>

          {/* Logo */}
          <div className="flex-1 lg:flex-initial flex items-center justify-center lg:justify-start">
            <button
              onClick={() => handleNavClick('/')}
              className="flex items-center gap-2 group cursor-pointer focus:outline-hidden"
              id="header-logo-link"
            >
              <img
                src={BRAND_LOGO_URL}
                alt="AuraTint"
                className="h-12 sm:h-14 w-auto object-contain transition-transform duration-200 group-hover:scale-105"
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
              <div className="text-left hidden sm:block">
                <span className="font-heading text-xl sm:text-2xl font-bold tracking-wider text-black block leading-none">
                  AURA<span className="text-[#b20000]">TINT</span>
                </span>
                <span className="text-[9px] tracking-[0.25em] text-neutral-500 font-bold block uppercase mt-0.5">
                  Smart Window Tint
                </span>
              </div>
            </button>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center space-x-6 text-[14px] font-medium tracking-wide">
            <button
              onClick={() => handleNavClick('/')}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === '/' 
                  ? 'text-[#b20000] font-bold border-b-2 border-[#b20000]' 
                  : 'text-neutral-800 hover:text-[#b20000]'
              }`}
              id="nav-link-home"
            >
              Home
            </button>
            <button
              onClick={() => handleNavClick('/products/smarttint-pro-instant-privacy-climate-control')}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === '/products/smarttint-pro-instant-privacy-climate-control' 
                  ? 'text-[#b20000] font-bold border-b-2 border-[#b20000]' 
                  : 'text-neutral-800 hover:text-[#b20000]'
              }`}
              id="nav-link-product"
            >
              Car Smart Tint
            </button>
            <button
              onClick={() => handleNavClick('/products/architectural-window-tint-sheets')}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === '/products/architectural-window-tint-sheets' 
                  ? 'text-[#b20000] font-bold border-b-2 border-[#b20000]' 
                  : 'text-neutral-800 hover:text-[#b20000]'
              }`}
              id="nav-link-architectural"
            >
              Home & Office Sheets
            </button>
            <button
              onClick={() => handleNavClick('/pages/contact')}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === '/pages/contact' 
                  ? 'text-[#b20000] font-bold border-b-2 border-[#b20000]' 
                  : 'text-neutral-800 hover:text-[#b20000]'
              }`}
              id="nav-link-contact"
            >
              Contact Us
            </button>
            <button
              onClick={() => handleNavClick('/track')}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 ${
                currentRoute === '/track' 
                  ? 'text-[#b20000] font-bold border-b-2 border-[#b20000]' 
                  : 'text-neutral-800 hover:text-[#b20000]'
              }`}
              id="nav-link-track"
            >
              Track Order
            </button>

            <button
              onClick={() => handleNavClick('/admin')}
              className={`cursor-pointer py-1 transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                currentRoute === '/admin' 
                  ? 'text-[#b20000] font-bold border-b-2 border-[#b20000]' 
                  : 'text-neutral-600 hover:text-[#b20000]'
              }`}
              id="nav-link-admin"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </button>
          </nav>

          {/* Right Action Icons: Country selector, Search, Cart */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            {/* Country Selector Button */}
            <button
              type="button"
              id="country-selector-btn"
              onClick={onOpenCountryModal}
              className="hidden sm:flex items-center gap-1.5 text-xs text-neutral-700 hover:text-black py-1 px-2.5 rounded-sm hover:bg-neutral-100 transition-colors"
              title="Change country / currency"
            >
              <Globe className="w-3.5 h-3.5 text-neutral-500" />
              <span className="font-medium">{currentCountry.name} | {currentCountry.currency} {currentCountry.symbol}</span>
              <ChevronDown className="w-3 h-3 text-neutral-400" />
            </button>

            {/* Search Button */}
            <button
              type="button"
              id="header-search-btn"
              onClick={onOpenSearchModal}
              className="p-2 text-neutral-700 hover:text-black rounded-full hover:bg-neutral-100 transition-colors cursor-pointer"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Cart Button */}
            <button
              type="button"
              id="header-cart-btn"
              onClick={onOpenCart}
              className="relative p-2 text-neutral-800 hover:text-black rounded-full hover:bg-neutral-100 transition-colors cursor-pointer"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="w-5 h-5 sm:w-6 sm:h-6" />
              {cartCount > 0 && (
                <span 
                  id="cart-count-badge"
                  className="absolute -top-1 -right-1 bg-[#b20000] text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-xs"
                >
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/50 transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          
          {/* Drawer content */}
          <div className="fixed inset-y-0 left-0 max-w-xs w-full bg-white shadow-xl flex flex-col z-50 animate-in slide-in-from-left duration-200">
            {/* Header */}
            <div className="p-4 border-b border-neutral-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img
                  src={BRAND_LOGO_URL}
                  alt="AuraTint"
                  className="h-10 w-auto object-contain"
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
                <span className="font-heading text-lg font-bold">
                  AURA<span className="text-[#b20000]">TINT</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-neutral-500 hover:text-black rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Links */}
            <div className="py-6 px-4 space-y-4 flex-1 overflow-y-auto font-medium text-base">
              <button
                onClick={() => handleNavClick('/')}
                className={`block w-full text-left py-2 px-3 rounded-md transition-colors ${
                  currentRoute === '/' ? 'bg-neutral-100 font-bold text-[#b20000]' : 'text-neutral-800 hover:bg-neutral-50'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => handleNavClick('/products/smarttint-pro-instant-privacy-climate-control')}
                className={`block w-full text-left py-2 px-3 rounded-md transition-colors ${
                  currentRoute === '/products/smarttint-pro-instant-privacy-climate-control' ? 'bg-neutral-100 font-bold text-[#b20000]' : 'text-neutral-800 hover:bg-neutral-50'
                }`}
              >
                Car Smart Tint
              </button>
              <button
                onClick={() => handleNavClick('/products/architectural-window-tint-sheets')}
                className={`block w-full text-left py-2 px-3 rounded-md transition-colors ${
                  currentRoute === '/products/architectural-window-tint-sheets' ? 'bg-neutral-100 font-bold text-[#b20000]' : 'text-neutral-800 hover:bg-neutral-50'
                }`}
              >
                Home & Office Sheets
              </button>
              <button
                onClick={() => handleNavClick('/pages/contact')}
                className={`block w-full text-left py-2 px-3 rounded-md transition-colors ${
                  currentRoute === '/pages/contact' ? 'bg-neutral-100 font-bold text-[#b20000]' : 'text-neutral-800 hover:bg-neutral-50'
                }`}
              >
                Contact Us
              </button>
              <button
                id="mobile-nav-link-track"
                onClick={() => handleNavClick('/track')}
                className={`block w-full text-left py-2 px-3 rounded-md transition-colors ${
                  currentRoute === '/track' ? 'bg-neutral-100 font-bold text-[#b20000]' : 'text-neutral-800 hover:bg-neutral-50'
                }`}
              >
                Track Order
              </button>

              <button
                id="mobile-nav-link-admin"
                onClick={() => handleNavClick('/admin')}
                className={`w-full flex items-center gap-2 text-left py-2 px-3 rounded-md transition-colors ${
                  currentRoute === '/admin' ? 'bg-neutral-100 font-bold text-[#b20000]' : 'text-neutral-800 hover:bg-neutral-50'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-neutral-500" />
                <span>Admin Panel Login</span>
              </button>
            </div>

            {/* Mobile country selector & footer */}
            <div className="p-4 border-t border-neutral-200 bg-neutral-50 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenCountryModal();
                }}
                className="w-full flex items-center justify-between p-2.5 bg-white border border-neutral-200 rounded-md text-sm text-neutral-700"
              >
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-neutral-500" />
                  <span>{currentCountry.name}</span>
                </div>
                <span className="font-semibold text-neutral-900">{currentCountry.currency} {currentCountry.symbol}</span>
              </button>
              <p className="text-xs text-neutral-500 text-center">
                © 2026, AuraTint. Powered by Shopify
              </p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};
