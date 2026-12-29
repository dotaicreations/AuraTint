import React, { useState, useEffect } from 'react';
import {
  Star,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ShoppingBag,
  ShieldCheck,
  Truck,
  Ruler,
  Building2,
  Home,
  Sun,
  Eye,
  EyeOff,
  CheckCircle2
} from 'lucide-react';
import { Country, PageRoute, ArchitecturalFinish } from '../types';
import {
  architecturalProductData,
  architecturalFinishes,
  windowPresets,
  calculateSheetPricing,
  SHIPPING_PROTECTION_PRICE,
  FT_PER_M,
  SQ_FT_PER_SQ_M
} from '../data/siteData';

export interface CustomSheetPayload {
  finish: ArchitecturalFinish;
  width: number;
  length: number;
  unit: 'ft' | 'm';
  quantity: number;
  areaSqFt: number;
  unitPrice: number;
  unitComparePrice: number;
  discountPercent: number;
}

interface ArchitecturalProductPageProps {
  onAddCustomSheetToCart: (payload: CustomSheetPayload) => void;
  onNavigate: (route: PageRoute) => void;
  currentCountry: Country;
  shippingProtection: boolean;
  onToggleShippingProtection: (enabled: boolean) => void;
}

const MAX_WIDTH_FT = 6;
const MIN_WIDTH_FT = 1;
const MAX_LENGTH_FT = 50;
const MIN_LENGTH_FT = 1;

export const ArchitecturalProductPage: React.FC<ArchitecturalProductPageProps> = ({
  onAddCustomSheetToCart,
  onNavigate,
  currentCountry,
  shippingProtection,
  onToggleShippingProtection
}) => {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  const [selectedFinishId, setSelectedFinishId] = useState<string>(architecturalFinishes[0].id);
  const [unit, setUnit] = useState<'ft' | 'm'>('ft');
  const [width, setWidth] = useState<number>(4);
  const [length, setLength] = useState<number>(6);
  const [quantity, setQuantity] = useState<number>(1);
  const [previewFrosted, setPreviewFrosted] = useState<boolean>(true);
  const [isAdded, setIsAdded] = useState<boolean>(false);
  const [showStickyBar, setShowStickyBar] = useState<boolean>(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [presetCategory, setPresetCategory] = useState<'All' | 'Home' | 'Office'>('All');

  useEffect(() => {
    const handleScroll = () => setShowStickyBar(window.scrollY > 680);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const selectedFinish =
    architecturalFinishes.find((f) => f.id === selectedFinishId) || architecturalFinishes[0];

  const pricing = calculateSheetPricing(selectedFinish, width, length, unit, quantity);

  const minW = unit === 'ft' ? MIN_WIDTH_FT : Number((MIN_WIDTH_FT / FT_PER_M).toFixed(1));
  const maxW = unit === 'ft' ? MAX_WIDTH_FT : Number((MAX_WIDTH_FT / FT_PER_M).toFixed(1));
  const minL = unit === 'ft' ? MIN_LENGTH_FT : Number((MIN_LENGTH_FT / FT_PER_M).toFixed(1));
  const maxL = unit === 'ft' ? MAX_LENGTH_FT : Number((MAX_LENGTH_FT / FT_PER_M).toFixed(1));
  const stepVal = unit === 'ft' ? 0.5 : 0.1;

  const formatMoney = (usdAmount: number) =>
    `${currentCountry.symbol}${(usdAmount * currentCountry.rate).toFixed(2)}`;

  const unitAreaLabel = unit === 'ft' ? 'sq ft' : 'm²';
  const rateDisplay =
    unit === 'ft'
      ? `${formatMoney(selectedFinish.pricePerSqFt)} / sq ft`
      : `${formatMoney(selectedFinish.pricePerSqFt * SQ_FT_PER_SQ_M)} / m²`;

  const handleUnitChange = (nextUnit: 'ft' | 'm') => {
    if (nextUnit === unit) return;
    if (nextUnit === 'm') {
      setWidth(Number(Math.min(1.8, Math.max(0.3, width / FT_PER_M)).toFixed(2)));
      setLength(Number(Math.min(15.2, Math.max(0.3, length / FT_PER_M)).toFixed(2)));
    } else {
      setWidth(Number(Math.min(MAX_WIDTH_FT, Math.max(MIN_WIDTH_FT, width * FT_PER_M)).toFixed(1)));
      setLength(Number(Math.min(MAX_LENGTH_FT, Math.max(MIN_LENGTH_FT, length * FT_PER_M)).toFixed(1)));
    }
    setUnit(nextUnit);
  };

  const handleDimensionChange = (field: 'width' | 'length', rawValue: string) => {
    const parsed = parseFloat(rawValue);
    if (Number.isNaN(parsed)) return;
    if (field === 'width') {
      setWidth(Math.min(maxW, Math.max(minW, parsed)));
    } else {
      setLength(Math.min(maxL, Math.max(minL, parsed)));
    }
  };

  const handlePresetClick = (presetWidthFt: number, presetLengthFt: number) => {
    if (unit === 'ft') {
      setWidth(presetWidthFt);
      setLength(presetLengthFt);
    } else {
      setWidth(Number((presetWidthFt / FT_PER_M).toFixed(2)));
      setLength(Number((presetLengthFt / FT_PER_M).toFixed(2)));
    }
  };

  const handleAddClick = () => {
    onAddCustomSheetToCart({
      finish: selectedFinish,
      width: Number(width.toFixed(2)),
      length: Number(length.toFixed(2)),
      unit,
      quantity,
      areaSqFt: pricing.singleAreaSqFt,
      unitPrice: pricing.unitPrice,
      unitComparePrice: pricing.unitComparePrice,
      discountPercent: pricing.discountPercent
    });
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 1800);
  };

  // Blueprint scaled rectangle ratio (keeps both width and length legible inside container)
  const rawRatio = width / Math.max(length, 0.1);
  const clampedRatio = Math.min(2.2, Math.max(0.45, rawRatio));
  const previewMaxHeight = 148;
  const previewMaxWidth = 240;
  const rectW =
    clampedRatio >= previewMaxWidth / previewMaxHeight
      ? previewMaxWidth
      : Math.round(previewMaxHeight * clampedRatio);
  const rectH =
    clampedRatio >= previewMaxWidth / previewMaxHeight
      ? Math.round(previewMaxWidth / clampedRatio)
      : previewMaxHeight;

  const visiblePresets =
    presetCategory === 'All'
      ? windowPresets
      : windowPresets.filter((p) => p.category === presetCategory);

  const areaSavingsPercent = Math.round(
    (1 - pricing.totalPrice / Math.max(pricing.totalComparePrice, 1)) * 100
  );

  const activeTierLabel =
    pricing.discountPercent === 25
      ? '25% Bulk Savings Unlocked'
      : pricing.discountPercent === 15
      ? '15% Project Savings Unlocked'
      : pricing.discountPercent === 10
      ? '10% Multi-Panel Savings Unlocked'
      : 'Order 20+ sq ft or 2+ sheets to save up to 25%';

  return (
    <div className="bg-white min-h-screen text-[#121212]">
      {/* Breadcrumb */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-2">
        <nav className="flex items-center gap-2 text-xs text-neutral-500">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="hover:text-neutral-900 transition-colors cursor-pointer"
          >
            Home
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-neutral-900 font-medium">Architectural Tint Sheets</span>
        </nav>
      </div>

      {/* 1. MAIN PRODUCT SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: STICKY GALLERY & LIVE SHEET PREVIEW */}
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-5">
            {/* Main Stage */}
            <div className="relative aspect-4/3 bg-neutral-100 rounded-lg overflow-hidden border border-neutral-200">
              {imageErrors[selectedImageIndex] ? (
                <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-neutral-100 to-neutral-200 text-neutral-500 p-6 text-center">
                  <Building2 className="w-10 h-10 mb-2 text-neutral-400" />
                  <span className="font-heading text-lg uppercase text-neutral-700">
                    {architecturalProductData.title}
                  </span>
                </div>
              ) : (
                <img
                  src={architecturalProductData.images[selectedImageIndex]}
                  alt={`${architecturalProductData.title} - view ${selectedImageIndex + 1}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImageErrors((prev) => ({ ...prev, [selectedImageIndex]: true }))
                  }
                  className={`w-full h-full object-cover transition-opacity duration-200 ${
                    selectedImageIndex === 4 ? 'object-left' : 'object-center'
                  }`}
                />
              )}

              <button
                type="button"
                onClick={() =>
                  setSelectedImageIndex((prev) =>
                    prev === 0 ? architecturalProductData.images.length - 1 : prev - 1
                  )
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-neutral-900 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedImageIndex((prev) =>
                    prev === architecturalProductData.images.length - 1 ? 0 : prev + 1
                  )
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-neutral-900 flex items-center justify-center shadow-sm transition-colors cursor-pointer"
                aria-label="Next image"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="absolute bottom-3 right-3 px-2.5 py-1 bg-black/70 text-white text-xs tabular-nums rounded-sm">
                {selectedImageIndex + 1} / {architecturalProductData.images.length}
              </div>
            </div>

            {/* Thumbnails */}
            <div className="grid grid-cols-5 gap-2.5">
              {architecturalProductData.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`relative aspect-4/3 rounded-md overflow-hidden border-2 transition-all cursor-pointer ${
                    selectedImageIndex === idx
                      ? 'border-[#b20000] opacity-100'
                      : 'border-neutral-200 hover:border-neutral-400 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`Architectural tint view ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover ${
                      idx === 4 ? 'object-left' : 'object-center'
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Live Scaled Cut Blueprint Card */}
            <div className="bg-neutral-50 border border-neutral-200 rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading text-sm font-bold uppercase tracking-wide text-neutral-900">
                    Scaled Sheet Cut Preview
                  </h3>
                  <p className="text-xs text-neutral-500 mt-0.5 tabular-nums">
                    {width} {unit} W × {length} {unit} L · {selectedFinish.shortLabel}
                  </p>
                </div>

                {selectedFinish.switchable && (
                  <button
                    type="button"
                    onClick={() => setPreviewFrosted((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-neutral-300 hover:border-neutral-900 text-neutral-900 rounded-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {previewFrosted ? (
                      <>
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview Clear</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>Preview Frosted</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Architectural Window Frame Diagram */}
              <div className="flex items-center justify-center py-4 bg-white border border-neutral-200 rounded-md min-h-[210px]">
                <div className="flex flex-col items-center">
                  {/* Width label */}
                  <div className="flex items-center gap-2 text-xs font-semibold text-neutral-700 tabular-nums mb-1.5">
                    <span className="h-px w-6 bg-neutral-400" />
                    <span>
                      Width: {width} {unit}
                    </span>
                    <span className="h-px w-6 bg-neutral-400" />
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* Sheet pane */}
                    <div
                      style={{ width: `${rectW}px`, height: `${rectH}px` }}
                      className="relative rounded-xs border-2 border-neutral-900 overflow-hidden transition-all duration-200 bg-gradient-to-br from-sky-200 via-sky-100 to-emerald-50"
                    >
                      {/* Subtle window horizon inside diagram */}
                      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-emerald-900/35 to-transparent" />
                      <div className="absolute right-4 top-4 w-7 h-7 rounded-full bg-amber-100/90" />

                      {/* Tint finish overlay */}
                      <div
                        className={`absolute inset-0 transition-opacity duration-200 ${
                          selectedFinish.switchable && !previewFrosted
                            ? selectedFinish.previewClearClass || 'bg-transparent'
                            : selectedFinish.previewTintClass
                        }`}
                      />

                      {/* Subtle architectural mullion crosshair */}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span
                          className={`text-xs font-semibold tabular-nums px-2 py-0.5 rounded-xs ${
                            selectedFinish.id === 'arch-pdlc-frost' && previewFrosted
                              ? 'bg-neutral-900/80 text-white'
                              : 'bg-black/65 text-white'
                          }`}
                        >
                          {pricing.singleAreaSqFt} sq ft
                        </span>
                      </div>
                    </div>

                    {/* Length label */}
                    <div className="text-xs font-semibold text-neutral-700 tabular-nums flex flex-col items-center">
                      <span className="w-px h-5 bg-neutral-400" />
                      <span className="my-1 whitespace-nowrap">
                        {length} {unit}
                      </span>
                      <span className="text-[11px] font-normal text-neutral-500">Length</span>
                      <span className="w-px h-5 bg-neutral-400" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Clean unboxed spec row */}
              <div className="grid grid-cols-3 gap-4 pt-1 text-xs">
                <div>
                  <span className="text-neutral-500 block">Sheet Area</span>
                  <span className="font-semibold text-neutral-900 tabular-nums">
                    {pricing.singleAreaSqFt} sq ft ({pricing.singleAreaSqM} m²)
                  </span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Heat Rejection</span>
                  <span className="font-semibold text-neutral-900 tabular-nums">
                    {selectedFinish.heatRejection}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-500 block">UV Protection</span>
                  <span className="font-semibold text-neutral-900 tabular-nums">
                    {selectedFinish.uvBlock}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT: CONTIGUOUS BUY BOX & LENGTH/WIDTH CONFIGURATOR */}
          <div className="lg:col-span-6 space-y-6">
            {/* Rating + Title + Subtitle */}
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-neutral-700">
                <div className="flex text-amber-400" aria-label="4.9 out of 5 stars">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="font-semibold tabular-nums">4.9</span>
                <span aria-hidden="true">·</span>
                <span>{architecturalProductData.buyersCount}</span>
              </div>

              <h1 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 leading-tight [text-wrap:balance]">
                {architecturalProductData.title}
              </h1>

              <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                {architecturalProductData.description}
              </p>

              {/* Dynamic Calculated Price */}
              <div className="flex flex-wrap items-baseline gap-3 pt-2 pb-1 border-b border-neutral-200">
                <span className="font-heading text-3xl sm:text-4xl font-bold text-[#121212] tabular-nums">
                  {formatMoney(pricing.totalPrice)}
                </span>
                <span className="font-heading text-lg text-neutral-400 line-through tabular-nums">
                  {formatMoney(pricing.totalComparePrice)}
                </span>
                <span className="text-xs font-semibold text-[#b20000] tabular-nums">
                  Save {areaSavingsPercent}% · {rateDisplay}
                </span>
              </div>
            </div>

            {/* STEP 1: CHOOSE FILM FINISH */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-neutral-900">
                  01. Select Film Finish
                </h2>
                <span className="text-xs text-neutral-500">{selectedFinish.vlt}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {architecturalFinishes.map((finish) => {
                  const active = finish.id === selectedFinishId;
                  const rateLabel =
                    unit === 'ft'
                      ? `${formatMoney(finish.pricePerSqFt)}/sq ft`
                      : `${formatMoney(finish.pricePerSqFt * SQ_FT_PER_SQ_M)}/m²`;

                  return (
                    <button
                      key={finish.id}
                      type="button"
                      onClick={() => setSelectedFinishId(finish.id)}
                      className={`text-left p-3 rounded-md border-2 transition-all cursor-pointer ${
                        active
                          ? 'border-[#b20000] bg-neutral-50'
                          : 'border-neutral-200 bg-white hover:border-neutral-400'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1.5">
                        <span
                          className={`w-4 h-4 rounded-xs border shrink-0 ${finish.swatchClass}`}
                        />
                        <span className="font-heading font-bold text-xs uppercase text-neutral-900 truncate">
                          {finish.shortLabel}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-neutral-900 tabular-nums block">
                        {rateLabel}
                      </span>
                      <span className="text-[11px] text-neutral-500 block mt-0.5 leading-snug">
                        {finish.privacyLevel}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-neutral-600">{selectedFinish.tagline}</p>
            </div>

            {/* STEP 2: ENTER LENGTH & WIDTH */}
            <div className="space-y-4 pt-2 border-t border-neutral-200">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-heading text-sm font-bold uppercase tracking-wide text-neutral-900">
                  02. Choose Sheet Width & Length
                </h2>

                {/* Unit toggle segmented control */}
                <div className="flex items-center p-0.5 bg-neutral-100 border border-neutral-200 rounded-sm">
                  <button
                    type="button"
                    onClick={() => handleUnitChange('ft')}
                    className={`px-3 py-1 text-xs font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      unit === 'ft'
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Feet (ft)
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUnitChange('m')}
                    className={`px-3 py-1 text-xs font-semibold rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      unit === 'm'
                        ? 'bg-white text-neutral-900 shadow-xs'
                        : 'text-neutral-600 hover:text-neutral-900'
                    }`}
                  >
                    Meters (m)
                  </button>
                </div>
              </div>

              {/* Width & Length Dual Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Width Input + Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="arch-width-input"
                      className="text-xs font-semibold text-neutral-800"
                    >
                      Sheet Width ({unit})
                    </label>
                    <span className="text-[11px] text-neutral-500 tabular-nums">
                      Max {maxW} {unit}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="arch-width-input"
                      type="number"
                      min={minW}
                      max={maxW}
                      step={stepVal}
                      value={width}
                      onChange={(e) => handleDimensionChange('width', e.target.value)}
                      className="w-full h-11 px-3 pr-10 text-base font-semibold tabular-nums border border-neutral-300 rounded-sm focus:outline-hidden focus:border-neutral-900"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-500">
                      {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`Width slider in ${unit}`}
                    min={minW}
                    max={maxW}
                    step={stepVal}
                    value={width}
                    onChange={(e) => handleDimensionChange('width', e.target.value)}
                    className="w-full accent-[#b20000] cursor-pointer"
                  />
                </div>

                {/* Length Input + Slider */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="arch-length-input"
                      className="text-xs font-semibold text-neutral-800"
                    >
                      Sheet Length ({unit})
                    </label>
                    <span className="text-[11px] text-neutral-500 tabular-nums">
                      Max {maxL} {unit}
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      id="arch-length-input"
                      type="number"
                      min={minL}
                      max={maxL}
                      step={stepVal}
                      value={length}
                      onChange={(e) => handleDimensionChange('length', e.target.value)}
                      className="w-full h-11 px-3 pr-10 text-base font-semibold tabular-nums border border-neutral-300 rounded-sm focus:outline-hidden focus:border-neutral-900"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-neutral-500">
                      {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label={`Length slider in ${unit}`}
                    min={minL}
                    max={maxL}
                    step={stepVal}
                    value={length}
                    onChange={(e) => handleDimensionChange('length', e.target.value)}
                    className="w-full accent-[#b20000] cursor-pointer"
                  />
                </div>
              </div>

              {/* Common Window Size Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs text-neutral-500 font-medium">
                    Quick-fill common window sizes:
                  </span>
                  <div className="flex items-center gap-1">
                    {(['All', 'Home', 'Office'] as const).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPresetCategory(cat)}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          presetCategory === cat
                            ? 'bg-neutral-900 text-white'
                            : 'text-neutral-600 hover:bg-neutral-100'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {visiblePresets.map((preset) => {
                    const isPresetActive =
                      Math.abs(pricing.widthFt - preset.widthFt) < 0.08 &&
                      Math.abs(pricing.lengthFt - preset.lengthFt) < 0.08;
                    const displayNote =
                      unit === 'ft'
                        ? `${preset.widthFt}×${preset.lengthFt} ft`
                        : `${(preset.widthFt / FT_PER_M).toFixed(1)}×${(
                            preset.lengthFt / FT_PER_M
                          ).toFixed(1)} m`;

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handlePresetClick(preset.widthFt, preset.lengthFt)}
                        className={`px-3 py-1.5 text-xs border rounded-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                          isPresetActive
                            ? 'border-[#b20000] bg-neutral-900 text-white font-semibold'
                            : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
                        }`}
                      >
                        {preset.label} · {displayNote}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* AREA & QUANTITY VOLUME TIER TABLE */}
            <div className="bg-neutral-50 border border-neutral-200 rounded-md p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-neutral-900">
                  Bulk Area & Multi-Sheet Pricing
                </span>
                <span className="text-emerald-700 font-semibold">{activeTierLabel}</span>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center tabular-nums">
                {[
                  { label: '20+ sq ft / 2 sheets', pct: 10 },
                  { label: '40+ sq ft / 3 sheets', pct: 15 },
                  { label: '80+ sq ft / 4+ sheets', pct: 25 }
                ].map((tier) => {
                  const unlocked = pricing.discountPercent === tier.pct;
                  return (
                    <div
                      key={tier.pct}
                      className={`p-2 rounded-xs border text-xs ${
                        unlocked
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold'
                          : 'border-neutral-200 bg-white text-neutral-600'
                      }`}
                    >
                      <span className="block font-heading text-sm font-bold">
                        {tier.pct}% Extra Off
                      </span>
                      <span className="text-[11px] block mt-0.5">{tier.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* STEP 3: QUANTITY & ADD TO CART */}
            <div className="space-y-3 pt-1">
              <div className="flex items-center justify-between text-xs text-neutral-700 tabular-nums">
                <span>
                  Total Cut Area:{' '}
                  <strong className="text-neutral-900">
                    {pricing.totalAreaSqFt} sq ft (
                    {(pricing.totalAreaSqFt / SQ_FT_PER_SQ_M).toFixed(2)} m²)
                  </strong>
                </span>
                <span>
                  Per Sheet:{' '}
                  <strong className="text-neutral-900">{formatMoney(pricing.unitPrice)}</strong>
                </span>
              </div>

              <div className="flex items-center gap-3">
                {/* Quantity stepper */}
                <div className="flex items-center border border-neutral-300 rounded-sm bg-white overflow-hidden h-12 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQuantity((prev) => Math.max(1, prev - 1))}
                    className="w-10 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-100 transition-colors text-lg font-bold cursor-pointer"
                    aria-label="Decrease sheet quantity"
                  >
                    −
                  </button>
                  <span className="w-11 text-center font-bold text-neutral-900 text-sm tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((prev) => prev + 1)}
                    className="w-10 h-full flex items-center justify-center text-neutral-700 hover:bg-neutral-100 transition-colors text-lg font-bold cursor-pointer"
                    aria-label="Increase sheet quantity"
                  >
                    +
                  </button>
                </div>

                {/* Add to Cart */}
                <button
                  type="button"
                  id="arch-add-to-cart-btn"
                  onClick={handleAddClick}
                  className={`flex-1 h-12 font-heading font-bold uppercase tracking-wider text-sm sm:text-base rounded-xs shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap px-4 ${
                    isAdded
                      ? 'bg-emerald-700 text-white'
                      : 'bg-[#055c38] hover:bg-[#044a2d] text-white'
                  }`}
                >
                  {isAdded ? (
                    <>
                      <Check className="w-5 h-5 stroke-[3]" />
                      <span>Added to Cart</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                      <span className="tabular-nums">
                        Add Custom Sheet · {formatMoney(pricing.totalPrice)}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* SHIPPING PROTECTION TOGGLE ($10 EXTRA) */}
            <div
              onClick={() => onToggleShippingProtection(!shippingProtection)}
              className={`p-3.5 rounded-lg border-2 transition-colors cursor-pointer ${
                shippingProtection
                  ? 'border-emerald-600 bg-emerald-50/70'
                  : 'border-neutral-200 bg-neutral-50/80 hover:border-neutral-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <div
                    className={`p-1.5 rounded-full shrink-0 mt-0.5 ${
                      shippingProtection
                        ? 'bg-emerald-600 text-white'
                        : 'bg-neutral-200 text-neutral-500'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="font-heading font-bold text-xs uppercase text-neutral-900 tracking-wide">
                      Shipping Protection · Recommended
                    </span>
                    <p className="text-[11px] text-neutral-600 mt-0.5 leading-snug">
                      Add $10 extra for transit damage or loss protection. Any creased, damaged, or
                      lost roll is 100% refunded or replaced.
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-bold text-xs text-neutral-900 block tabular-nums">
                    +{formatMoney(SHIPPING_PROTECTION_PRICE)}
                  </span>
                  <input
                    type="checkbox"
                    checked={shippingProtection}
                    onChange={(e) => onToggleShippingProtection(e.target.checked)}
                    onClick={(e) => e.stopPropagation()}
                    aria-label="Toggle shipping protection"
                    className="w-4 h-4 text-emerald-600 rounded-sm focus:ring-emerald-500 cursor-pointer mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Free Shipping & Rigid Tube Trust Strip */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs text-neutral-600 border-y border-neutral-200 py-3.5">
              <div className="flex flex-col items-center gap-1">
                <Truck className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-neutral-900">Worldwide Shipping</span>
                <span className="text-[11px] text-neutral-500">On all items</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <Ruler className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-neutral-900">Exact Cut</span>
                <span className="text-[11px] text-neutral-500">By length & width</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span className="font-semibold text-neutral-900">10-Year Rating</span>
                <span className="text-[11px] text-neutral-500">No peel or fade</span>
              </div>
            </div>

            {/* Included Accessories */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span>Included Free With Every Custom Cut Order</span>
              </div>
              <ul className="space-y-1.5 text-xs text-neutral-700">
                {architecturalProductData.bonuses.map((bonus) => (
                  <li
                    key={bonus.title}
                    className="flex items-center justify-between py-1 border-b border-neutral-100 last:border-b-0"
                  >
                    <span>{bonus.title}</span>
                    <span className="font-semibold text-emerald-700 tabular-nums">
                      {bonus.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 2. BUILT FOR HOME & OFFICE WINDOWS */}
      <section className="bg-neutral-50 border-y border-neutral-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 [text-wrap:balance]">
              Engineered for Homes, Studios & Glass Offices
            </h2>
            <p className="text-neutral-600 text-sm sm:text-base mt-2">
              Stop overpaying for oversized retail rolls and throwing away half the film. Order the
              exact length and width for each pane.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
            <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden flex flex-col">
              <div className="aspect-4/3 bg-neutral-100 overflow-hidden">
                <img
                  src={architecturalProductData.images[1]}
                  alt="House living room sliding glass windows with AuraTint architectural tint"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500 mb-1.5">
                    <Home className="w-3.5 h-3.5" />
                    <span>Residential Windows</span>
                  </div>
                  <h3 className="font-heading text-2xl font-bold uppercase text-neutral-900">
                    Living Rooms, Bathrooms & Patio Doors
                  </h3>
                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                    Lower indoor heat buildup in west-facing rooms, protect hardwood floors and
                    furniture from UV fading, and replace dusty blinds in bathrooms with frosted
                    switchable daylight.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-600 pt-2 border-t border-neutral-100">
                  <Sun className="w-3.5 h-3.5 text-[#b20000]" />
                  <span>Recommended: Solar Charcoal 20% or Smart Frosted PDLC</span>
                </div>
              </div>
            </div>

            <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden flex flex-col">
              <div className="aspect-4/3 bg-neutral-100 overflow-hidden">
                <img
                  src={architecturalProductData.images[0]}
                  alt="Modern office conference room with switchable frosted glass partition"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500 mb-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Commercial & Office Glass</span>
                  </div>
                  <h3 className="font-heading text-2xl font-bold uppercase text-neutral-900">
                    Conference Rooms, Storefronts & Partitions
                  </h3>
                  <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
                    Keep open-plan offices bright while securing instant privacy during board
                    meetings and client calls. Cut monitor glare across sunny corner offices and
                    save on commercial HVAC bills.
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-600 pt-2 border-t border-neutral-100">
                  <Building2 className="w-3.5 h-3.5 text-[#b20000]" />
                  <span>Recommended: Smart Frosted PDLC or One-Way Silver Mirror</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. HOW TO MEASURE */}
      <section className="py-16 sm:py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900">
            How to Measure in 3 Steps
          </h2>
          <p className="text-neutral-600 text-sm sm:text-base mt-1.5">
            Fast sizing for single windows, patio sliders, and multi-panel office glass walls.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-neutral-200 pt-8">
          <div>
            <span className="font-heading text-sm font-bold text-[#b20000] tabular-nums">01.</span>
            <h3 className="font-heading text-xl font-bold uppercase text-neutral-900 mt-1">
              Measure Exposed Glass Width
            </h3>
            <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
              Measure straight across the visible glass between the left and right rubber gaskets.
              Single continuous sheets are available up to 6 ft (1.8 m) wide.
            </p>
          </div>

          <div>
            <span className="font-heading text-sm font-bold text-[#b20000] tabular-nums">02.</span>
            <h3 className="font-heading text-xl font-bold uppercase text-neutral-900 mt-1">
              Measure Glass Length (Height)
            </h3>
            <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
              Measure from the top gasket to the bottom sill. Select any length from 1 ft up to 50
              ft (15 m) for seamless vertical drops or horizontal partition runs.
            </p>
          </div>

          <div>
            <span className="font-heading text-sm font-bold text-[#b20000] tabular-nums">03.</span>
            <h3 className="font-heading text-xl font-bold uppercase text-neutral-900 mt-1">
              Apply & Flush-Trim
            </h3>
            <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
              Use the included felt squeegee to smooth from the center outward, then glide the
              precision blade along the window gasket for a factory-sealed edge.
            </p>
          </div>
        </div>
      </section>

      {/* 4. REVIEWS */}
      <section className="bg-neutral-50 border-y border-neutral-200 py-16 sm:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900">
                Customer Installations
              </h2>
              <p className="text-sm text-neutral-600 mt-1 tabular-nums">
                4.9 average rating across 128 verified residential and commercial orders.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {architecturalProductData.reviews.map((review) => (
              <article
                key={review.id}
                className="bg-white border border-neutral-200 rounded-lg p-6 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex text-amber-400">
                    {[...Array(review.rating)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <span className="text-xs text-neutral-500">{review.date}</span>
                </div>
                {review.title && (
                  <h3 className="font-heading text-lg font-bold uppercase text-neutral-900">
                    {review.title}
                  </h3>
                )}
                <p className="text-sm text-neutral-600 leading-relaxed">{review.content}</p>
                <div className="flex items-center gap-2 text-xs text-neutral-500 pt-2 border-t border-neutral-100">
                  <span className="font-semibold text-neutral-900">{review.author}</span>
                  <span aria-hidden="true">·</span>
                  <span>Verified Buyer</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{review.productName.split('·')[1]?.trim()}</span>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 5. FAQS */}
      <section className="py-16 sm:py-20 max-w-4xl mx-auto px-4 sm:px-6">
        <h2 className="font-heading text-3xl sm:text-4xl font-bold uppercase tracking-tight text-neutral-900 text-center mb-10">
          Architectural Sheet FAQs
        </h2>

        <div className="divide-y divide-neutral-200 border-y border-neutral-200">
          {architecturalProductData.faqs.map((faq, idx) => (
            <div key={faq.question}>
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full py-5 flex items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="font-heading text-base sm:text-lg font-bold uppercase text-neutral-900">
                  {faq.question}
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-neutral-500 shrink-0 transition-transform duration-200 ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <p className="pb-5 text-sm text-neutral-600 leading-relaxed">{faq.answer}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* STICKY BOTTOM BAR */}
      {showStickyBar && (
        <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-neutral-200 shadow-lg py-2.5 px-4 sm:px-6">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="font-heading font-bold text-sm uppercase text-neutral-900 truncate">
                {selectedFinish.shortLabel} · {width}×{length} {unit}
              </div>
              <div className="text-xs text-neutral-600 tabular-nums">
                {quantity} sheet{quantity > 1 ? 's' : ''} · {formatMoney(pricing.totalPrice)} · Worldwide
                Shipping
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddClick}
              className={`h-10 px-5 font-heading font-bold uppercase tracking-wider text-xs sm:text-sm rounded-xs transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                isAdded
                  ? 'bg-emerald-700 text-white'
                  : 'bg-[#055c38] hover:bg-[#044a2d] text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isAdded ? 'Added' : 'Add to Cart'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
