import React, { useState } from 'react';
import { X, Search, Check, Globe } from 'lucide-react';
import { Country } from '../types';
import { countriesList } from '../data/siteData';

interface CountryModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCountry: Country;
  onSelectCountry: (country: Country) => void;
}

export const CountryModal: React.FC<CountryModalProps> = ({
  isOpen,
  onClose,
  currentCountry,
  onSelectCountry
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const filtered = countriesList.filter(
    c => c.name.toLowerCase().includes(query.toLowerCase()) || 
         c.currency.toLowerCase().includes(query.toLowerCase()) ||
         c.code.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" 
        onClick={onClose} 
      />

      {/* Modal Card */}
      <div className="relative bg-white rounded-lg max-w-md w-full shadow-2xl overflow-hidden z-10 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-neutral-700" />
            <h3 className="font-heading text-lg font-bold uppercase tracking-wider text-neutral-900">
              Select Country & Currency
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-neutral-400 hover:text-black rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="p-4 border-b border-neutral-100">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by country or currency..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-neutral-50 border border-neutral-200 rounded-md focus:outline-hidden focus:border-black focus:bg-white transition-colors"
              autoFocus
            />
          </div>
        </div>

        {/* Countries List */}
        <div className="flex-1 overflow-y-auto p-2 divide-y divide-neutral-50">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-sm text-neutral-500">
              No country found matching "{query}"
            </div>
          ) : (
            filtered.map((item) => {
              const isSelected = item.code === currentCountry.code;
              return (
                <button
                  key={item.code}
                  onClick={() => {
                    onSelectCountry(item);
                    onClose();
                  }}
                  className={`w-full flex items-center justify-between p-3 rounded-md text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-neutral-100 font-semibold' : 'hover:bg-neutral-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono bg-neutral-200 text-neutral-700 px-1.5 py-0.5 rounded-sm">
                      {item.code}
                    </span>
                    <span className="text-sm text-neutral-900">{item.name}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neutral-500 font-medium">
                      {item.currency} ({item.symbol})
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-[#b20000]" />}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-neutral-100 bg-neutral-50 text-center text-xs text-neutral-500">
          Prices will be automatically converted based on standard daily rates.
        </div>
      </div>
    </div>
  );
};
