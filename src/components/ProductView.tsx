import React, { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ChevronLeft, ChevronRight, Minus, Plus, RotateCw, Ruler, Share2, X } from 'lucide-react';
import { GarmentSize, Product, SIZE_GUIDE_MEASUREMENTS } from '../data/products';
import { WARDROBE_ITEMS } from '../data/wardrobe';
import { FlippableGarment } from './FlippableGarment';
import { CursorMode } from './Cursor';
import { RollingText } from './Nav';

interface ProductViewProps {
  product: Product | null;
  productIndex: number;
  totalProducts: number;
  onClose: () => void;
  onNavigate: (direction: -1 | 1) => void;
  onAddToBag: (product: Product, size: GarmentSize, quantity: number) => void;
  reducedMotion: boolean;
  onCursorMode: (mode: CursorMode) => void;
  sizeGuideOpen?: boolean;
  onOpenSizeGuide?: () => void;
  onCloseSizeGuide?: () => void;
  suspendHotkeys?: boolean;
}

export const ProductView: React.FC<ProductViewProps> = ({
  product,
  productIndex,
  totalProducts,
  onClose,
  onNavigate,
  onAddToBag,
  reducedMotion,
  onCursorMode,
  sizeGuideOpen: controlledSizeGuideOpen,
  onOpenSizeGuide,
  onCloseSizeGuide,
  suspendHotkeys = false,
}) => {
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [selectedSize, setSelectedSize] = useState<GarmentSize | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [internalSizeGuideOpen, setInternalSizeGuideOpen] = useState(false);
  const [sheetExpanded, setSheetExpanded] = useState(false);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [shareFeedback, setShareFeedback] = useState(false);

  const isControlledSizeGuide = controlledSizeGuideOpen !== undefined;
  const sizeGuideOpen = isControlledSizeGuide
    ? controlledSizeGuideOpen
    : internalSizeGuideOpen;

  const openSizeGuideModal = useCallback(() => {
    if (onOpenSizeGuide) {
      onOpenSizeGuide();
    } else {
      setInternalSizeGuideOpen(true);
    }
  }, [onOpenSizeGuide]);

  const closeSizeGuideModal = useCallback(() => {
    if (onCloseSizeGuide) {
      onCloseSizeGuide();
    } else {
      setInternalSizeGuideOpen(false);
    }
  }, [onCloseSizeGuide]);

  // Reset per-product transient selections when switching products
  useEffect(() => {
    setSide('front');
    setSelectedSize(null);
    setQuantity(1);
    setSizeError(false);
    setAddedFeedback(false);
    setShareFeedback(false);
    if (!isControlledSizeGuide) {
      setInternalSizeGuideOpen(false);
    }
  }, [product?.id, isControlledSizeGuide]);

  // Keyboard navigation: Escape closes, Left/Right switches garments
  useEffect(() => {
    if (!product || suspendHotkeys) return;

    const handleKey = (e: KeyboardEvent) => {
      if (sizeGuideOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeSizeGuideModal();
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSlideDir(1);
        onNavigate(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlideDir(-1);
        onNavigate(-1);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, suspendHotkeys, sizeGuideOpen, closeSizeGuideModal, onClose, onNavigate]);

  const handleAddClick = () => {
    if (!product) return;
    if (!selectedSize) {
      setSizeError(true);
      window.setTimeout(() => setSizeError(false), 600);
      return;
    }
    onAddToBag(product, selectedSize, quantity);
    setAddedFeedback(true);
    window.setTimeout(() => setAddedFeedback(false), 1400);
  };

  const handleShare = async () => {
    if (!product) return;
    try {
      const url = window.location.href;
      if (navigator.share) await navigator.share({ title: product.name, text: product.tagline, url });
      else await navigator.clipboard.writeText(url);
      setShareFeedback(true);
      window.setTimeout(() => setShareFeedback(false), 2400);
    } catch { /* Sharing may be cancelled. */ }
  };

  if (!product) return null;

  const { theme } = product;
  const fitLabel = /oversized|boxy/i.test(product.fitNotes) ? 'Oversized / boxy'
    : /relaxed|loose|generous/i.test(product.fitNotes) ? 'Relaxed'
    : /tailored|slim/i.test(product.fitNotes) ? 'Tailored' : 'Studio fit';
  const category = WARDROBE_ITEMS.find((item) => item.id === product.id)?.category;
  const showTopwearChart = category !== 'bottoms' && category !== 'accessories';
  const mutedBorder = theme.isDark ? 'border-white/15' : 'border-[#141414]/15';
  const subtleBg = theme.isDark ? 'bg-white/[0.06]' : 'bg-[#141414]/[0.05]';

  const staggerContainer = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: reducedMotion ? 0 : 0.055,
        delayChildren: reducedMotion ? 0 : 0.16,
      },
    },
  };

  const staggerItem = {
    hidden: { opacity: 0, y: 14 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reducedMotion ? 0.05 : 0.55, ease: [0.16, 1, 0.3, 1] as const },
    },
  };

  return (
    <motion.div
      key="product-inspection-view"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: reducedMotion ? 0.08 : 0.55, ease: [0.87, 0, 0.13, 1] } }}
      transition={{ duration: reducedMotion ? 0.08 : 0.75, ease: [0.87, 0, 0.13, 1] }}
      role="dialog"
      aria-modal="true"
      aria-label={`${product.name} inspection`}
      data-cursor-surface={theme.isDark ? 'dark' : 'light'}
      className="fixed inset-0 z-40 overflow-hidden"
      style={{
        backgroundColor: theme.background,
        color: theme.textPrimary,
        transition: reducedMotion ? 'none' : 'background-color 0.9s cubic-bezier(0.87, 0, 0.13, 1), color 0.5s ease',
      }}
    >
      {/* Pattern Overlay (Verdant Stripes / Architectural Micro Grid) */}
      {theme.pattern === 'stripes' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 pattern-verdant-stripes" />
      )}
      {theme.pattern === 'grid' && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 pattern-micro-grid" />
      )}

      {/* Tinted Studio Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{ background: theme.vignette }}
      />

      {/* Architectural Frame Lines */}
      <div
        className={`pointer-events-none absolute inset-3 sm:inset-5 border transition-colors duration-700 ${
          theme.isDark ? 'border-white/12' : 'border-[#141414]/12'
        }`}
      >
        <div
          className={`hidden lg:block absolute inset-y-0 left-[52%] w-px ${
            theme.isDark ? 'bg-white/[0.06]' : 'bg-[#141414]/[0.06]'
          }`}
        />
      </div>

      {/* Giant Tone-on-Tone Product Ghost Wordmark behind the garment */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`wordmark-${product.id}`}
          initial={{ opacity: 0, scale: 1.06 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: reducedMotion ? 0.05 : 0.75, ease: [0.16, 1, 0.3, 1] }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[24%] lg:top-[30%] flex items-center justify-center overflow-hidden select-none z-[2]"
        >
          <span
            className="font-expanded font-bold uppercase text-[20vw] sm:text-[18vw] lg:text-[16vw] leading-none tracking-[-0.04em] whitespace-nowrap"
            style={{ color: theme.wordmarkColor }}
          >
            {product.shortWordmark}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* Top Chrome Suspension Rods + Continuous Horizontal Chrome Rail */}
      <div className="pointer-events-none absolute top-0 left-[17%] w-[3px] h-[16%] lg:h-[18%] chrome-rod z-10" />
      <div className="pointer-events-none absolute top-0 right-[17%] w-[3px] h-[16%] lg:h-[18%] chrome-rod z-10" />
      <div className="pointer-events-none absolute top-[16%] lg:top-[18%] left-0 right-0 h-[7px] chrome-rail z-10">
        <div className="absolute left-[17%] -top-[4px] -translate-x-1/2 w-[11px] h-[15px] rounded-sm chrome-rod border border-black/20" />
        <div className="absolute right-[17%] -top-[4px] translate-x-1/2 w-[11px] h-[15px] rounded-sm chrome-rod border border-black/20" />
      </div>

      {/* Main Layout Stage */}
      <div className="relative z-20 w-full h-full max-w-[1640px] mx-auto">
        {/* LEFT: Hanging Enlarged Garment locked onto the Chrome Rail */}
        <div className="absolute top-[16%] lg:top-[18%] left-1/2 lg:left-[30%] -translate-x-1/2 w-[265px] sm:w-[320px] lg:w-[380px] pointer-events-auto">
          <AnimatePresence mode="wait" custom={slideDir}>
            <motion.div
              key={product.id}
              custom={slideDir}
              initial={{
                opacity: 0,
                x: slideDir * 90,
                scale: reducedMotion ? 1.15 : 0.94,
              }}
              animate={{
                opacity: 1,
                x: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                x: -slideDir * 90,
                scale: reducedMotion ? 1.15 : 0.94,
              }}
              transition={{
                duration: reducedMotion ? 0.08 : 0.65,
                ease: [0.16, 1, 0.3, 1],
              }}
              style={{ transformOrigin: '50% 8px', marginTop: '-6px' }}
              className="relative"
            >
              {/* Subtle camera push-in scale locked to hanger hook */}
              <motion.div
                initial={{ scale: reducedMotion ? 1 : 0.88 }}
                animate={{ scale: 1.18 }}
                transition={{ duration: reducedMotion ? 0.05 : 0.85, ease: [0.16, 1, 0.3, 1] }}
                style={{ transformOrigin: '50% 8px' }}
                className="w-full aspect-[500/560] cursor-pointer"
                onClick={() => setSide((s) => (s === 'front' ? 'back' : 'front'))}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
              >
                <FlippableGarment
                  product={product}
                  side={side}
                  reducedMotion={reducedMotion}
                  className="w-full h-full"
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Mobile floating Front/Back & Prev/Next garment switcher controls (outside transformed parent) */}
        {!sheetExpanded && (
          <div className="lg:hidden fixed inset-x-0 bottom-[41.5svh] flex items-center justify-center gap-2 z-25 pointer-events-auto">
            <button
              type="button"
              onClick={() => {
                setSlideDir(-1);
                onNavigate(-1);
              }}
              aria-label="Previous garment"
              className={`w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center ${mutedBorder} ${subtleBg}`}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSide((s) => (s === 'front' ? 'back' : 'front'))}
              className={`px-3.5 py-1.5 rounded-full border backdrop-blur-md font-mono-tech text-[10px] uppercase tracking-[0.18em] flex items-center gap-1.5 ${mutedBorder} ${subtleBg}`}
            >
              <RotateCw className="w-3 h-3" />
              <span>{side === 'front' ? 'View Back' : 'View Front'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSlideDir(1);
                onNavigate(1);
              }}
              aria-label="Next garment"
              className={`w-9 h-9 rounded-full border backdrop-blur-md flex items-center justify-center ${mutedBorder} ${subtleBg}`}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* DESKTOP RIGHT PANEL: Editorial Details, Size, Add to Bag */}
        <div className="hidden lg:flex absolute top-[18%] right-8 xl:right-14 bottom-6 w-[43%] max-w-[520px] flex-col justify-start pt-3 overflow-y-auto subtle-scroll pr-2">
          <motion.div
            key={`panel-${product.id}`}
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            className="flex flex-col"
          >
            {/* Top utility row: Return to Collection + Prev/Next */}
            <motion.div variants={staggerItem} className="flex items-center justify-between gap-4 pb-3 border-b border-current/12">
              <button
                type="button"
                onClick={onClose}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
                className="group inline-flex items-center gap-2 font-mono-tech text-[10.5px] uppercase tracking-[0.2em] opacity-80 hover:opacity-100 transition-opacity"
              >
                <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-1" />
                <RollingText text="RETURN TO COLLECTION" />
              </button>

              <div className="flex items-center gap-2">
                <button type="button" onClick={handleShare} aria-label="Share this garment"
                  className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase tracking-[0.12em] opacity-75 hover:opacity-100">
                  <Share2 className="w-3.5 h-3.5" /> {shareFeedback ? 'Link ready' : 'Share'}
                </button>
                <span className="font-mono-tech text-[10px] tracking-[0.18em] opacity-60 mr-1">
                  {String(productIndex + 1).padStart(2, '0')} / {String(totalProducts).padStart(2, '0')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSlideDir(-1);
                    onNavigate(-1);
                  }}
                  onMouseEnter={() => onCursorMode('pointer')}
                  onMouseLeave={() => onCursorMode('default')}
                  aria-label="Previous product"
                  className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${mutedBorder} hover:bg-current/10`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSlideDir(1);
                    onNavigate(1);
                  }}
                  onMouseEnter={() => onCursorMode('pointer')}
                  onMouseLeave={() => onCursorMode('default')}
                  aria-label="Next product"
                  className={`w-8 h-8 rounded-full border flex items-center justify-center transition-colors ${mutedBorder} hover:bg-current/10`}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>

            {/* FRONT / BACK View Pills */}
            <motion.div variants={staggerItem} className="mt-3.5 flex items-center justify-between">
              <div className={`inline-flex items-center p-1 rounded-full border ${mutedBorder} ${subtleBg}`}>
                {(['front', 'back'] as const).map((viewSide) => {
                  const active = side === viewSide;
                  return (
                    <button
                      key={viewSide}
                      type="button"
                      onClick={() => setSide(viewSide)}
                      onMouseEnter={() => onCursorMode('pointer')}
                      onMouseLeave={() => onCursorMode('default')}
                      className={`px-4 py-1 rounded-full font-mono-tech text-[10px] uppercase tracking-[0.18em] transition-all ${
                        active
                          ? theme.isDark
                            ? 'bg-[#F4F1EA] text-[#141414] font-semibold'
                            : 'bg-[#141414] text-[#EFEDE8] font-semibold'
                          : 'opacity-70 hover:opacity-100'
                      }`}
                    >
                      {viewSide}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono-tech text-[10px] tracking-[0.18em] uppercase opacity-60">
                {product.sku}
              </span>
            </motion.div>

            {/* Collection Label + Name + Price */}
            <motion.div variants={staggerItem} className="mt-3.5">
              <p
                className="font-mono-tech text-[10.5px] uppercase tracking-[0.22em]"
                style={{ color: theme.textMuted }}
              >
                {product.collection}
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-4">
                <h1 className="font-expanded text-2xl xl:text-[34px] font-semibold leading-[1.06] tracking-tight">
                  {product.name}
                </h1>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <span className="font-mono-tech text-lg font-medium tracking-tight">
                  ${product.price}
                </span>
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full border border-current/25"
                  style={{ backgroundColor: product.swatchHex }}
                />
                <span className="font-mono-tech text-[10px] tracking-[0.12em] uppercase opacity-70">
                  {product.colorName}
                </span>
              </div>
            </motion.div>

            {/* Editorial Description */}
            <motion.p
              variants={staggerItem}
              className="mt-3 text-[13px] leading-relaxed"
              style={{ color: theme.textMuted }}
            >
              {product.description}
            </motion.p>

            {/* Fabric & Details */}
            <motion.div variants={staggerItem} className="mt-3.5 pt-3 border-t border-current/12">
              <h2 className="font-mono-tech text-[10px] uppercase tracking-[0.22em] opacity-70 mb-2">
                Fabric &amp; Details
              </h2>
              <ul className="space-y-1 text-[12px]">
                {product.fabricDetails.map((detail, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono-tech text-[10px] opacity-45 mt-0.5">—</span>
                    <span className="opacity-90">{detail}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {/* Size Selector + Size Guide */}
            <motion.div variants={staggerItem} className="mt-4 pt-3 border-t border-current/12">
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`font-mono-tech text-[10.5px] uppercase tracking-[0.2em] ${
                    sizeError ? 'text-red-400 font-semibold' : 'opacity-80'
                  }`}
                >
                  {sizeError ? 'Please select a size' : `Select Size ${selectedSize ? `· ${selectedSize}` : ''}`}
                </span>
                <button
                  type="button"
                  onClick={openSizeGuideModal}
                  onMouseEnter={() => onCursorMode('pointer')}
                  onMouseLeave={() => onCursorMode('default')}
                  className="editorial-link inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.18em] opacity-75 hover:opacity-100"
                >
                  <Ruler className="w-3 h-3" />
                  <span>Size Guide</span>
                </button>
              </div>

              <div className={`grid grid-cols-5 gap-2 ${sizeError ? 'animate-shake' : ''}`}>
                {product.sizes.map((size) => {
                  const isSelected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeError(false);
                      }}
                      onMouseEnter={() => onCursorMode('pointer')}
                      onMouseLeave={() => onCursorMode('default')}
                      className={`py-2 rounded-lg border font-mono-tech text-xs font-medium tracking-[0.14em] transition-all ${
                        isSelected
                          ? theme.isDark
                            ? 'bg-[#F4F1EA] text-[#141414] border-[#F4F1EA]'
                            : 'bg-[#141414] text-[#EFEDE8] border-[#141414]'
                          : sizeError
                          ? 'border-red-400/80 bg-red-500/10'
                          : `${mutedBorder} ${subtleBg} hover:border-current/45`
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
              <div className={`mt-3 rounded-xl border px-3 py-2.5 ${mutedBorder} ${subtleBg}`}>
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.15em] opacity-70">Fit · {fitLabel}</p>
                <p className="mt-1 text-xs leading-relaxed">{product.fitNotes}</p>
              </div>
            </motion.div>

            {/* Quantity Stepper + ADD TO BAG CTA */}
            <motion.div variants={staggerItem} className="mt-4 flex items-stretch gap-3 pb-3">
              <div
                className={`inline-flex items-center rounded-full border px-2 ${mutedBorder} ${subtleBg}`}
              >
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-8 h-10 flex items-center justify-center opacity-75 hover:opacity-100"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-7 text-center font-mono-tech text-xs font-medium">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  aria-label="Increase quantity"
                  className="w-8 h-10 flex items-center justify-center opacity-75 hover:opacity-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <motion.button
                type="button"
                whileHover={reducedMotion ? undefined : { scale: 1.015 }}
                whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                onClick={handleAddClick}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
                className={`flex-1 py-3.5 px-6 rounded-full font-mono-tech text-xs font-semibold uppercase tracking-[0.22em] transition-all shadow-lg ${
                  addedFeedback
                    ? 'bg-emerald-600 text-white'
                    : theme.isDark
                    ? 'bg-[#F4F1EA] text-[#141414] hover:bg-white'
                    : 'bg-[#141414] text-[#EFEDE8] hover:bg-black'
                }`}
              >
                {addedFeedback
                  ? 'ADDED TO BAG ✓'
                  : `ADD TO BAG — $${product.price * quantity}`}
              </motion.button>
            </motion.div>
          </motion.div>
        </div>

        {/* MOBILE DRAGGABLE BOTTOM SHEET + STICKY ADD TO BAG */}
        <motion.div
          drag="y"
          dragConstraints={{ top: -220, bottom: 0 }}
          dragElastic={0.08}
          onDragEnd={(_, info) => {
            if (info.offset.y < -45 || info.velocity.y < -250) setSheetExpanded(true);
            else if (info.offset.y > 45 || info.velocity.y > 250) setSheetExpanded(false);
          }}
          animate={{ height: sheetExpanded ? '72svh' : '40svh' }}
          transition={{ type: 'spring', stiffness: 280, damping: 32 }}
          className={`lg:hidden fixed inset-x-0 bottom-0 z-30 rounded-t-3xl border-t backdrop-blur-2xl flex flex-col shadow-[0_-18px_48px_rgba(0,0,0,0.32)] ${
            theme.isDark
              ? 'bg-[#141414]/92 border-white/15 text-[#F4F1EA]'
              : 'bg-[#F7F5F0]/94 border-[#141414]/15 text-[#141414]'
          }`}
        >
          {/* Drag Handle + Return */}
          <div className="pt-2.5 pb-2 px-5 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setSheetExpanded((e) => !e)}
              aria-label="Toggle product details sheet"
              className="w-10 h-1 rounded-full bg-current opacity-25 mb-2.5"
            />
            <div className="w-full flex items-center justify-between">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.16em] opacity-80"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Collection</span>
              </button>
              <span className="font-mono-tech text-[10px] opacity-60">
                {String(productIndex + 1).padStart(2, '0')} / {String(totalProducts).padStart(2, '0')}
              </span>
              <button type="button" onClick={handleShare} aria-label="Share this garment" className="inline-flex items-center gap-1 text-[10px] font-mono-tech uppercase">
                <Share2 className="w-3.5 h-3.5" /> {shareFeedback ? 'Link ready' : 'Share'}
              </button>
            </div>
          </div>

          {/* Scrollable sheet interior */}
          <div className="flex-1 overflow-y-auto px-5 pb-24">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-expanded text-xl font-semibold leading-tight">{product.name}</h2>
              <span className="font-mono-tech text-base font-medium">${product.price}</span>
            </div>
            <p className="font-mono-tech text-[9.5px] uppercase tracking-[0.18em] opacity-60 mt-1">
              {product.collection} · {product.colorName}
            </p>

            {/* Size Selector */}
            <div className="mt-4">
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`font-mono-tech text-[10px] uppercase tracking-[0.18em] ${
                    sizeError ? 'text-red-400 font-semibold' : 'opacity-75'
                  }`}
                >
                  {sizeError ? 'Select a size first' : `Size ${selectedSize ?? ''}`}
                </span>
                <button
                  type="button"
                  onClick={openSizeGuideModal}
                  className="font-mono-tech text-[10px] uppercase tracking-[0.16em] underline opacity-75"
                >
                  Size Guide
                </button>
              </div>
              <div className={`grid grid-cols-5 gap-1.5 ${sizeError ? 'animate-shake' : ''}`}>
                {product.sizes.map((size) => {
                  const active = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setSelectedSize(size);
                        setSizeError(false);
                      }}
                      className={`py-2 rounded-lg border font-mono-tech text-xs font-medium ${
                        active
                          ? theme.isDark
                            ? 'bg-[#F4F1EA] text-[#141414] border-[#F4F1EA]'
                            : 'bg-[#141414] text-[#EFEDE8] border-[#141414]'
                          : `${mutedBorder} ${subtleBg}`
                      }`}
                    >
                      {size}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`mt-3 rounded-xl border px-3 py-2.5 ${mutedBorder} ${subtleBg}`}>
              <p className="font-mono-tech text-[10px] uppercase tracking-[0.15em] opacity-70">Fit · {fitLabel}</p>
              <p className="mt-1 text-xs leading-relaxed">{product.fitNotes}</p>
            </div>

            <p className="mt-4 text-xs leading-relaxed opacity-80">{product.description}</p>

            <div className="mt-4 pt-3 border-t border-current/12">
              <h3 className="font-mono-tech text-[9.5px] uppercase tracking-[0.18em] opacity-65 mb-2">
                Fabric &amp; Details
              </h3>
              <ul className="space-y-1 text-xs opacity-85">
                {product.fabricDetails.map((d, i) => (
                  <li key={i}>— {d}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Sticky Add to Bag bar on mobile */}
          <div className="absolute inset-x-0 bottom-0 p-4 border-t border-current/10 bg-inherit backdrop-blur-xl flex items-center gap-2.5">
            <div className={`flex items-center rounded-full border px-1.5 ${mutedBorder} ${subtleBg}`}>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="w-7 h-9 flex items-center justify-center"
              >
                <Minus className="w-3 h-3" />
              </button>
              <span className="w-6 text-center font-mono-tech text-xs">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                aria-label="Increase quantity"
                className="w-7 h-9 flex items-center justify-center"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleAddClick}
              className={`flex-1 py-3 rounded-full font-mono-tech text-[11px] font-semibold uppercase tracking-[0.18em] ${
                addedFeedback
                  ? 'bg-emerald-600 text-white'
                  : theme.isDark
                  ? 'bg-[#F4F1EA] text-[#141414]'
                  : 'bg-[#141414] text-[#EFEDE8]'
              }`}
            >
              {addedFeedback ? 'ADDED ✓' : `ADD TO BAG — $${product.price * quantity}`}
            </button>
          </div>
        </motion.div>
      </div>

      {/* Size Guide Modal */}
      <AnimatePresence>
        {sizeGuideOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
            onClick={closeSizeGuideModal}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[#EFEDE8] text-[#141414] border border-[#141414]/15 p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#141414]/12">
                <div>
                  <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#63615C]">
                    Garment Specifications
                  </p>
                  <h3 className="font-expanded text-lg font-semibold mt-0.5">
                    Size Guide · {product.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeSizeGuideModal}
                  aria-label="Close size guide"
                  className="w-8 h-8 rounded-full border border-[#141414]/15 flex items-center justify-center hover:bg-[#141414] hover:text-[#EFEDE8] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed"><strong>Fit: {fitLabel}.</strong> {product.fitNotes}</p>
              {showTopwearChart ? <p className="mt-2 text-xs text-[#63615C]">General topwear reference measurements. Exact measurements for this piece are not yet available.</p>
                : <p className="mt-2 text-xs text-[#63615C]">Item-specific measurements are being prepared. Use the fit guidance above when choosing a size.</p>}
              {showTopwearChart && <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left font-mono-tech text-[11px]">
                  <thead>
                    <tr className="border-b border-[#141414]/15 text-[#63615C] uppercase">
                      <th className="py-2 pr-3">Size</th>
                      <th className="py-2 pr-3">Chest (1/2)</th>
                      <th className="py-2 pr-3">Shoulder</th>
                      <th className="py-2 pr-3">Length</th>
                      <th className="py-2">Sleeve</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SIZE_GUIDE_MEASUREMENTS.map((row) => (
                      <tr key={row.size} className="border-b border-[#141414]/8">
                        <td className="py-2.5 pr-3 font-semibold">{row.size}</td>
                        <td className="py-2.5 pr-3">{row.chest}</td>
                        <td className="py-2.5 pr-3">{row.shoulder}</td>
                        <td className="py-2.5 pr-3">{row.length}</td>
                        <td className="py-2.5">{row.sleeve}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>}

              <p className="mt-4 text-xs text-[#63615C]">
                For the best fit, compare these reference dimensions with a similar piece you own.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
