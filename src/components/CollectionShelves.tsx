import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
} from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, RotateCw } from 'lucide-react';
import { GarmentSize, PRODUCTS, Product } from '../data/products';
import { FlippableGarment } from './FlippableGarment';
import { CursorMode } from './Cursor';

gsap.registerPlugin(ScrollTrigger);

interface CollectionShelvesProps {
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
  reducedMotion: boolean;
  onCursorMode: (mode: CursorMode) => void;
}

interface CollectionCapsule {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  materialSpec: string;
  description: string;
  ghostWord: string;
  surfaceBg: string;
  surfaceVignette: string;
  surfaceBorder: string;
  textPrimary: string;
  textMuted: string;
  ghostColor: string;
  isDark: boolean;
  pattern?: 'stripes' | 'grid' | 'none';
  productIds: string[];
}

const CAPSULES: CollectionCapsule[] = [
  {
    id: 'nocturne',
    index: '01',
    title: 'NOCTURNE ARCHIVE',
    subtitle: 'DROP 01 · ARCHITECTURAL JERSEY',
    materialSpec: '300–310 GSM ORGANIC RING-SPUN COTTON',
    description:
      'Cut in wide dropped-shoulder blocks from enzyme-washed heavy cotton. Crimson chrome gothic wing iconography and arterial linework suspended against obsidian surfaces.',
    ghostWord: 'NOCTURNE',
    surfaceBg: '#121014',
    surfaceVignette:
      'radial-gradient(ellipse 85% 75% at 65% 45%, rgba(168, 24, 38, 0.2) 0%, rgba(18, 16, 20, 0.72) 55%, rgba(7, 6, 9, 0.96) 100%)',
    surfaceBorder: 'border-white/12',
    textPrimary: '#F4F1EA',
    textMuted: '#ACA6A3',
    ghostColor: 'rgba(209, 38, 54, 0.1)',
    isDark: true,
    pattern: 'grid',
    productIds: ['nocturne-wing-tee', 'bloodline-tee'],
  },
  {
    id: 'cote-botanica',
    index: '02',
    title: 'CÔTE & BOTANICA',
    subtitle: 'RESORT CAMP-COLLAR TAILORING',
    materialSpec: '140 GSM VISCOSE CREPE · 175 GSM BELGIAN LINEN',
    description:
      'Fluid French-milled viscose crepe and sun-washed raw flax linen cut with open Cuban camp lapels, contrast piping, and organic botanical chain-stitch embroidery.',
    ghostWord: 'ATELIER',
    surfaceBg: '#E6E1D5',
    surfaceVignette:
      'radial-gradient(ellipse 85% 75% at 65% 42%, rgba(255, 252, 246, 0.58) 0%, rgba(214, 206, 190, 0.45) 60%, rgba(176, 169, 152, 0.55) 100%)',
    surfaceBorder: 'border-[#141414]/14',
    textPrimary: '#161513',
    textMuted: '#5B5850',
    ghostColor: 'rgba(22, 21, 19, 0.08)',
    isDark: false,
    pattern: 'none',
    productIds: ['riviera-bowling-shirt', 'willow-botanical-shirt'],
  },
  {
    id: 'kyoto-essentials',
    index: '03',
    title: 'KYOTO & ESSENTIALS',
    subtitle: 'POPLIN & SILK-MODAL NARRATIVES',
    materialSpec: '155 GSM JAPANESE POPLIN · 130 GSM SILK TWILL',
    description:
      'High-twist yarn-dyed forest stripes paired with midnight Kyoto silk-modal twill featuring monochrome sakura boughs and snow-capped Mt. Fuji prints.',
    ghostWord: 'KYOTO',
    surfaceBg: '#13221A',
    surfaceVignette:
      'radial-gradient(ellipse 85% 75% at 65% 44%, rgba(44, 92, 62, 0.28) 0%, rgba(17, 30, 24, 0.72) 58%, rgba(8, 13, 12, 0.95) 100%)',
    surfaceBorder: 'border-white/12',
    textPrimary: '#F2EFE6',
    textMuted: '#B3C1B7',
    ghostColor: 'rgba(242, 239, 230, 0.07)',
    isDark: true,
    pattern: 'stripes',
    productIds: ['verdant-stripe-shirt', 'hanami-night-shirt'],
  },
];

const PULL_THRESHOLD = 54;

interface PullableGarmentSlotProps {
  product: Product;
  isDarkShelf: boolean;
  slotIndex: number;
  reducedMotion: boolean;
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
  onCursorMode: (mode: CursorMode) => void;
}

const PullableGarmentSlot: React.FC<PullableGarmentSlotProps> = ({
  product,
  isDarkShelf,
  slotIndex,
  reducedMotion,
  onSelectProduct,
  onQuickAdd,
  onCursorMode,
}) => {
  const [hovered, setHovered] = useState(false);
  const [manualFlip, setManualFlip] = useState(false);
  const [pullProgress, setPullProgress] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [quickAddedSize, setQuickAddedSize] = useState<GarmentSize | null>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springCfg = { stiffness: 210, damping: 20, mass: 0.9 };
  const smoothX = useSpring(rawX, springCfg);
  const smoothY = useSpring(rawY, springCfg);

  const pullRotate = useTransform(smoothX, [-70, 70], [-9, 9]);
  const pullScale = useTransform(smoothY, [-15, 0, 90], [0.98, 1, 1.18]);
  const rodHeight = useTransform(smoothY, (y) => `${Math.max(14, 34 + y)}px`);
  const shadowScale = useTransform(smoothY, [0, 90], [1, 1.32]);
  const shadowOpacity = useTransform(smoothY, [0, 90], [0.24, 0.48]);

  const maxPullRef = useRef(0);
  const readyRef = useRef(false);
  const lastOpenedAtRef = useRef(0);

  const openProductSafely = () => {
    const now = Date.now();
    if (now - lastOpenedAtRef.current < 300) return;
    lastOpenedAtRef.current = now;
    onSelectProduct(product);
  };

  useMotionValueEvent(rawY, 'change', (latestY) => {
    const dist = Math.max(0, latestY);
    const pct = Math.min(1, dist / PULL_THRESHOLD);
    setPullProgress(pct);
    const nowReady = dist >= PULL_THRESHOLD;
    if (nowReady !== readyRef.current) {
      readyRef.current = nowReady;
      if (isPulling) {
        onCursorMode(nowReady ? 'release' : 'pull');
      }
    }
  });

  const handleDragStart = () => {
    setIsPulling(true);
    maxPullRef.current = 0;
    readyRef.current = false;
    onCursorMode('pull');
  };

  const handleDrag = (_: unknown, info: { offset: { x: number; y: number } }) => {
    const radial = Math.hypot(info.offset.x * 0.5, Math.max(0, info.offset.y));
    maxPullRef.current = Math.max(maxPullRef.current, radial);
    if (radial >= PULL_THRESHOLD && !readyRef.current) {
      readyRef.current = true;
      onCursorMode('release');
    } else if (radial < PULL_THRESHOLD && readyRef.current) {
      readyRef.current = false;
      onCursorMode('pull');
    }
  };

  const handleDragEnd = (_: unknown, info: { offset: { x: number; y: number } }) => {
    setIsPulling(false);
    setPullProgress(0);
    const releasePull = Math.max(0, info.offset.y);
    const totalDrag = Math.hypot(info.offset.x, info.offset.y);

    rawX.set(0);
    rawY.set(0);

    if (releasePull >= PULL_THRESHOLD || (totalDrag < 8 && maxPullRef.current < 8)) {
      onCursorMode('default');
      openProductSafely();
    } else {
      onCursorMode(hovered ? 'pull' : 'default');
    }
  };

  const handleQuickAdd = (e: React.MouseEvent, size: GarmentSize) => {
    e.stopPropagation();
    onQuickAdd(product, size);
    setQuickAddedSize(size);
    window.setTimeout(() => {
      setQuickAddedSize((prev) => (prev === size ? null : prev));
    }, 1000);
  };

  const activeSide: 'front' | 'back' = hovered || manualFlip ? 'back' : 'front';
  const readyToOpen = pullProgress >= 1;

  return (
    <div className="shelf-garment-drop relative flex flex-col items-center">
      {/* Recessed Niche Frame Behind Each Hanging Garment */}
      <div
        className={`relative w-full pt-3 pb-5 px-3 sm:px-5 rounded-2xl border transition-colors duration-500 ${
          isDarkShelf
            ? 'bg-black/22 border-white/10 hover:border-white/25'
            : 'bg-white/38 border-[#141414]/10 hover:border-[#141414]/25'
        }`}
      >
        {/* Top Shelf Hanger Mount Bracket + Telescoping Chrome Pull Rod */}
        <div className="relative flex flex-col items-center">
          <div
            className="w-6 h-2.5 rounded-sm chrome-rod border border-black/25 z-20"
            aria-hidden="true"
          />
          {/* Telescoping rod extends cleanly downward when shirt is pulled */}
          <motion.div
            aria-hidden="true"
            style={{ height: rodHeight }}
            className="w-[3px] chrome-rod -mt-0.5 z-10 rounded-b-full"
          />
        </div>

        {/* Pullable Garment Interactive Body */}
        <div className="relative flex flex-col items-center -mt-3.5">
          <motion.div
            drag={!reducedMotion}
            dragConstraints={{ top: -12, bottom: 105, left: -55, right: 55 }}
            dragElastic={0.32}
            dragSnapToOrigin
            dragTransition={{ bounceStiffness: 220, bounceDamping: 19 }}
            style={{
              x: smoothX,
              y: smoothY,
              rotate: pullRotate,
              scale: pullScale,
              transformOrigin: '50% 10px',
            }}
            whileHover={reducedMotion ? undefined : { y: -5, scale: 1.03 }}
            whileTap={reducedMotion ? undefined : { scale: 1.05 }}
            onDragStart={handleDragStart}
            onDrag={handleDrag}
            onDragEnd={handleDragEnd}
            onClick={() => {
              if (!isPulling && maxPullRef.current < 8) {
                openProductSafely();
              }
            }}
            onMouseEnter={() => {
              setHovered(true);
              onCursorMode('pull');
            }}
            onMouseLeave={() => {
              setHovered(false);
              if (!isPulling) onCursorMode('default');
            }}
            role="button"
            tabIndex={0}
            aria-label={`Pull or click to inspect ${product.name}, $${product.price}`}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectProduct(product);
              }
            }}
            className="relative w-[220px] sm:w-[255px] aspect-[500/560] cursor-grab active:cursor-grabbing z-30 focus:outline-none focus-visible:ring-2 focus-visible:ring-current/40 rounded-xl will-change-transform touch-none"
          >
            <FlippableGarment
              product={product}
              side={activeSide}
              reducedMotion={reducedMotion}
              showShadow={false}
              className="w-full h-full pointer-events-none"
            />

            {/* Pull Progress Ring Overlay (appears actively while pulling garment) */}
            <AnimatePresence>
              {isPulling && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center z-40"
                >
                  <div
                    className={`px-3.5 py-1.5 rounded-full backdrop-blur-md border font-mono-tech text-[9.5px] uppercase tracking-[0.18em] shadow-lg flex items-center gap-2 transition-colors ${
                      readyToOpen
                        ? 'bg-emerald-500 text-white border-emerald-300'
                        : isDarkShelf
                        ? 'bg-[#141414]/85 text-[#F4F1EA] border-white/25'
                        : 'bg-white/90 text-[#141414] border-[#141414]/25'
                    }`}
                  >
                    <span
                      className="inline-block w-2 h-2 rounded-full bg-current transition-transform"
                      style={{ transform: `scale(${0.6 + pullProgress * 0.6})` }}
                    />
                    <span>{readyToOpen ? 'Release to View ↗' : 'Pull Further ↓'}</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          {/* Dynamic Ground Shelf Shadow expanding as shirt is pulled forward */}
          <motion.div
            aria-hidden="true"
            style={{
              scaleX: shadowScale,
              opacity: shadowOpacity,
            }}
            className="pointer-events-none -mt-1 mb-2 h-3.5 w-[55%] rounded-full bg-black blur-md"
          />
        </div>

        {/* Architectural Shelf Ledge & Metadata Bar */}
        <div
          className={`mt-1 pt-3 border-t flex flex-col gap-2.5 ${
            isDarkShelf ? 'border-white/12' : 'border-[#141414]/12'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono-tech text-[9.5px] opacity-55">
                  0{slotIndex + 1}
                </span>
                <h4 className="font-display text-sm sm:text-[15px] font-semibold truncate">
                  {product.name}
                </h4>
              </div>
              <p className="font-mono-tech text-[10px] opacity-65 mt-0.5">
                ${product.price} · {product.colorName}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setManualFlip((f) => !f);
                }}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
                aria-label={`Turn ${product.name} around`}
                title="Turn Front / Back"
                className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors ${
                  isDarkShelf
                    ? 'border-white/18 hover:bg-white hover:text-[#141414]'
                    : 'border-[#141414]/18 hover:bg-[#141414] hover:text-[#EFEDE8]'
                }`}
              >
                <RotateCw className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onSelectProduct(product)}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
                aria-label={`Open ${product.name}`}
                className={`px-2.5 py-1 rounded-full font-mono-tech text-[9.5px] uppercase tracking-[0.14em] inline-flex items-center gap-1 transition-colors ${
                  isDarkShelf
                    ? 'bg-[#F4F1EA] text-[#141414] hover:bg-white'
                    : 'bg-[#141414] text-[#EFEDE8] hover:bg-black'
                }`}
              >
                <span>View</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Shelf Ledge Quick-Add Pills */}
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono-tech text-[8.5px] uppercase tracking-[0.18em] opacity-55">
              Pull or Quick Add
            </span>
            <div className="flex items-center gap-1">
              {product.sizes.map((size) => {
                const added = quickAddedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={(e) => handleQuickAdd(e, size)}
                    onMouseEnter={() => onCursorMode('pointer')}
                    onMouseLeave={() => onCursorMode('default')}
                    className={`px-1.5 py-0.5 rounded-md font-mono-tech text-[9px] border transition-colors ${
                      added
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : isDarkShelf
                        ? 'border-white/15 hover:bg-[#F4F1EA] hover:text-[#141414]'
                        : 'border-[#141414]/15 hover:bg-[#141414] hover:text-[#EFEDE8]'
                    }`}
                  >
                    {added ? '✓' : size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CollectionShelves: React.FC<CollectionShelvesProps> = ({
  onSelectProduct,
  onQuickAdd,
  reducedMotion,
  onCursorMode,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [activeCapsule, setActiveCapsule] = useState<string>('all');

  const visibleCapsules = useMemo(() => {
    if (activeCapsule === 'all') return CAPSULES;
    return CAPSULES.filter((c) => c.id === activeCapsule);
  }, [activeCapsule]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.col-header-reveal', {
        y: 36,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.1,
        scrollTrigger: {
          trigger: el,
          start: 'top 84%',
          once: true,
        },
      });

      gsap.utils.toArray<HTMLElement>('.shelf-bay-block').forEach((bay) => {
        const rail = bay.querySelector('.shelf-rail-draw');
        const drops = bay.querySelectorAll('.shelf-garment-drop');
        const textLines = bay.querySelectorAll('.shelf-text-reveal');

        if (rail) {
          gsap.fromTo(
            rail,
            { scaleX: 0 },
            {
              scaleX: 1,
              duration: 1.05,
              ease: 'power3.inOut',
              transformOrigin: 'left center',
              scrollTrigger: {
                trigger: bay,
                start: 'top 82%',
                once: true,
              },
            }
          );
        }

        if (textLines.length) {
          gsap.from(textLines, {
            y: 26,
            opacity: 0,
            duration: 0.85,
            ease: 'power3.out',
            stagger: 0.08,
            scrollTrigger: {
              trigger: bay,
              start: 'top 82%',
              once: true,
            },
          });
        }

        if (drops.length) {
          gsap.from(drops, {
            y: -36,
            opacity: 0,
            duration: 0.9,
            ease: 'back.out(1.3)',
            stagger: 0.14,
            scrollTrigger: {
              trigger: bay,
              start: 'top 80%',
              once: true,
            },
          });
        }
      });
    }, el);

    const t = window.setTimeout(() => ScrollTrigger.refresh(), 160);
    return () => {
      window.clearTimeout(t);
      ctx.revert();
    };
  }, [reducedMotion, activeCapsule]);

  return (
    <section
      ref={sectionRef}
      id="collection"
      data-cursor-surface="light"
      className="relative w-full bg-[#EAE7E0] text-[#141414] border-t border-[#141414]/12 pt-28 sm:pt-32 pb-24 sm:pb-32 px-5 sm:px-10 overflow-hidden"
    >
      {/* Architectural structural vertical rules */}
      <div className="pointer-events-none absolute inset-y-0 left-[12%] w-px bg-[#141414]/[0.055]" />
      <div className="pointer-events-none absolute inset-y-0 right-[12%] w-px bg-[#141414]/[0.055]" />

      <div className="relative z-10 max-w-[1520px] mx-auto">
        {/* Section Editorial Header + Capsule Selector Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 border-b border-[#141414]/12">
          <div>
            <p className="col-header-reveal font-mono-tech text-[11px] uppercase tracking-[0.26em] text-[#63615C]">
              COLLECTION SHELVES · CAPSULES 01 — 03
            </p>
            <h2 className="col-header-reveal mt-3 font-expanded text-3xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.03] tracking-tight">
              Curated Wardrobe Shelves.
            </h2>
            <p className="col-header-reveal mt-3 text-sm sm:text-[15px] text-[#4F4D48] max-w-2xl">
              Explore every capsule across dedicated architectural display alcoves. Hover any piece
              to turn front-to-back, or physically grab and pull a shirt downward off its shelf rail
              to open full inspection.
            </p>
          </div>

          {/* Interactive Capsule Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter collection shelves"
            className="col-header-reveal inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-full bg-white/65 border border-[#141414]/12 backdrop-blur-md self-start lg:self-end"
          >
            {[
              { id: 'all', label: 'All Capsules (03)' },
              ...CAPSULES.map((c) => ({ id: c.id, label: `${c.index} · ${c.title.split(' ')[0]}` })),
            ].map((tab) => {
              const active = activeCapsule === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setActiveCapsule(tab.id)}
                  onMouseEnter={() => onCursorMode('pointer')}
                  onMouseLeave={() => onCursorMode('default')}
                  className={`relative px-3.5 py-1.5 rounded-full font-mono-tech text-[10px] uppercase tracking-[0.15em] transition-colors ${
                    active ? 'text-[#EFEDE8]' : 'text-[#141414]/70 hover:text-[#141414]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="collection-capsule-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#141414]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Curated Collection Shelves Stack */}
        <div className="mt-12 sm:mt-16 space-y-12 sm:space-y-16">
          <AnimatePresence mode="popLayout">
            {visibleCapsules.map((capsule) => {
              const shelfProducts = capsule.productIds
                .map((id) => PRODUCTS.find((p) => p.id === id))
                .filter((p): p is Product => Boolean(p));

              return (
                <motion.div
                  key={capsule.id}
                  layout
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: reducedMotion ? 0.08 : 0.55, ease: [0.16, 1, 0.3, 1] }}
                  data-cursor-surface={capsule.isDark ? 'dark' : 'light'}
                  className={`shelf-bay-block relative rounded-3xl border overflow-hidden p-6 sm:p-10 lg:p-12 ${capsule.surfaceBorder}`}
                  style={{
                    backgroundColor: capsule.surfaceBg,
                    color: capsule.textPrimary,
                  }}
                >
                  {/* Pattern + Tinted Studio Vignette */}
                  {capsule.pattern === 'stripes' && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 pattern-verdant-stripes" />
                  )}
                  {capsule.pattern === 'grid' && (
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 pattern-micro-grid" />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{ background: capsule.surfaceVignette }}
                  />

                  {/* Giant Ghost Capsule Typography */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-end pr-6 overflow-hidden select-none"
                  >
                    <span
                      className="font-expanded font-bold uppercase text-[15vw] lg:text-[11vw] leading-none tracking-[-0.04em] whitespace-nowrap"
                      style={{ color: capsule.ghostColor }}
                    >
                      {capsule.ghostWord}
                    </span>
                  </div>

                  {/* Shelf Alcove Content Grid */}
                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                    {/* Left Editorial Anchor Column */}
                    <div className="lg:col-span-4 flex flex-col justify-between">
                      <div>
                        <div className="shelf-text-reveal flex flex-wrap items-center gap-3 font-mono-tech text-[10.5px] uppercase tracking-[0.2em]">
                          <span className="px-3 py-0.5 rounded-full border border-current/25 whitespace-nowrap shrink-0">
                            CAPSULE {capsule.index} / 03
                          </span>
                          <span style={{ color: capsule.textMuted }}>{capsule.subtitle}</span>
                        </div>

                        <h3 className="shelf-text-reveal mt-5 font-expanded text-3xl sm:text-4xl font-semibold tracking-tight leading-[1.06]">
                          {capsule.title}
                        </h3>

                        <p
                          className="shelf-text-reveal mt-3 font-mono-tech text-[10px] uppercase tracking-[0.18em]"
                          style={{ color: capsule.textMuted }}
                        >
                          {capsule.materialSpec}
                        </p>

                        <p
                          className="shelf-text-reveal mt-4 text-sm leading-relaxed"
                          style={{ color: capsule.textMuted }}
                        >
                          {capsule.description}
                        </p>
                      </div>

                      {/* Tactile Pull Instruction Cue */}
                      <div
                        className={`shelf-text-reveal mt-7 pt-5 border-t flex items-center gap-3 ${
                          capsule.isDark ? 'border-white/14' : 'border-[#141414]/14'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 ${
                            capsule.isDark ? 'border-white/25' : 'border-[#141414]/25'
                          }`}
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-mono-tech text-[10px] uppercase tracking-[0.18em] opacity-80">
                          Pull any shirt downward off the shelf rail to inspect
                        </span>
                      </div>
                    </div>

                    {/* Right Interactive Pull-Out Wall Shelf */}
                    <div className="lg:col-span-8 relative pt-4">
                      {/* Horizontal Brushed Chrome Shelf Rail across top of garment bays */}
                      <div className="relative mb-2">
                        <div
                          className="shelf-rail-draw h-[6px] w-full rounded-full chrome-rail"
                          aria-hidden="true"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute left-4 -top-1 w-2.5 h-3.5 rounded-xs chrome-rod border border-black/25"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute right-4 -top-1 w-2.5 h-3.5 rounded-xs chrome-rod border border-black/25"
                        />
                      </div>

                      {/* Pullable Garment Bays */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 mt-4">
                        {shelfProducts.map((product, idx) => (
                          <PullableGarmentSlot
                            key={product.id}
                            product={product}
                            isDarkShelf={capsule.isDark}
                            slotIndex={idx}
                            reducedMotion={reducedMotion}
                            onSelectProduct={onSelectProduct}
                            onQuickAdd={onQuickAdd}
                            onCursorMode={onCursorMode}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
};
