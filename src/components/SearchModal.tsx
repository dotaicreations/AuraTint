import React, { useState } from 'react';
import { X, Search, ArrowRight, Star } from 'lucide-react';
import { PageRoute, Country } from '../types';
import { productData, architecturalProductData } from '../data/siteData';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (route: PageRoute) => void;
  currentCountry: Country;
}

interface SearchCatalogEntry {
  route: PageRoute;
  title: string;
  subtitle: string;
  image: string;
  priceText: string;
  compareText: string;
  rating: number;
  reviewCount: number;
  keywords: string;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  currentCountry
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const catalog: SearchCatalogEntry[] = [
    {
      route: '/products/smarttint-pro-instant-privacy-climate-control',
      title: productData.title,
      subtitle: 'Automotive · Instant PDLC kit with remote',
      image: productData.images[0],
      priceText: `${currentCountry.symbol}${(productData.price * currentCountry.rate).toFixed(2)} ${currentCountry.currency}`,
      compareText: `${currentCountry.symbol}${(productData.compareAtPrice * currentCountry.rate).toFixed(2)}`,
      rating: productData.rating,
      reviewCount: productData.ratingCount,
      keywords: 'car auto vehicle tint smart window privacy remote film kit'
    },
    {
      route: '/products/architectural-window-tint-sheets',
      title: architecturalProductData.title,
      subtitle: 'Home & Office · Custom length × width sheets',
      image: architecturalProductData.images[0],
      priceText: `From ${currentCountry.symbol}${(6.95 * currentCountry.rate).toFixed(2)}/sq ft`,
      compareText: `${currentCountry.symbol}${(13.5 * currentCountry.rate).toFixed(2)}/sq ft`,
      rating: architecturalProductData.rating,
      reviewCount: architecturalProductData.ratingCount,
      keywords: 'home house office architectural sheet roll length width custom glass partition patio bathroom frosted mirror charcoal solar'
    }
  ];

  const q = query.trim().toLowerCase();
  const results =
    q === ''
      ? catalog
      : catalog.filter(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.subtitle.toLowerCase().includes(q) ||
            item.keywords.includes(q)
        );

  const handleSelectProduct = (route: PageRoute) => {
    onNavigate(route);
    onClose();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-start justify-center p-4 pt-16 sm:pt-24">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-lg max-w-xl w-full shadow-2xl overflow-hidden z-10">
        <div className="p-4 sm:p-5 border-b border-neutral-100 flex items-center gap-3">
          <Search className="w-5 h-5 text-neutral-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search car tint, home & office sheets, frosted film..."
            className="flex-1 text-base text-neutral-900 placeholder-neutral-400 bg-transparent border-none focus:outline-hidden"
            autoFocus
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs text-neutral-400 hover:text-neutral-600 px-2 py-1 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-black rounded-full hover:bg-neutral-100 transition-colors cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-400 mb-3 tabular-nums">
            Products ({results.length})
          </h4>

          {results.length > 0 ? (
            <div className="space-y-2.5">
              {results.map((item) => (
                <div
                  key={item.route}
                  onClick={() => handleSelectProduct(item.route)}
                  className="flex items-center gap-4 p-3 rounded-lg border border-neutral-100 hover:border-neutral-300 hover:bg-neutral-50 transition-all cursor-pointer group"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-cover rounded-md bg-neutral-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5 text-xs text-neutral-500">
                      <div className="flex text-amber-400">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                      <span className="tabular-nums">({item.reviewCount} reviews)</span>
                    </div>
                    <h5 className="text-sm font-bold text-neutral-900 group-hover:text-[#b20000] transition-colors line-clamp-1">
                      {item.title}
                    </h5>
                    <p className="text-xs text-neutral-500 line-clamp-1">{item.subtitle}</p>
                    <div className="flex items-center gap-2 mt-1 tabular-nums">
                      <span className="text-sm font-bold text-neutral-900">{item.priceText}</span>
                      <span className="text-xs text-neutral-400 line-through">{item.compareText}</span>
                    </div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-neutral-400 group-hover:text-black group-hover:translate-x-1 transition-all shrink-0" />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-neutral-500 text-sm">
              No results found for "{query}". Try searching for "car tint", "office", or "sheet".
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-neutral-100">
            <span className="text-xs text-neutral-400 font-medium block mb-2">Popular searches:</span>
            <div className="flex flex-wrap gap-2">
              {['Car Tint', 'Home & Office', 'Frosted', 'Silver Mirror', 'Length & Width'].map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setQuery(tag === 'Length & Width' ? 'sheet' : tag)}
                  className="text-xs bg-neutral-100 hover:bg-neutral-200 text-neutral-700 px-3 py-1 rounded-sm transition-colors cursor-pointer"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
