import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, RotateCw, Search } from 'lucide-react';
import { WARDROBE_ITEMS } from '../data/wardrobe';
import type { WardrobeCapsuleId, WardrobeFilterCategory } from '../data/wardrobe';
import type { GarmentSize, Product } from '../data/products';
import type { CursorMode } from './Cursor';

type CapsuleFilter = 'all' | WardrobeCapsuleId;
type CategoryFilter = WardrobeFilterCategory;
type SortOrder = 'featured' | 'price-low' | 'price-high' | 'name';

interface CollectionShowcaseProps {
  onSelectProduct: (product: Product, visibleProducts: Product[]) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
  reducedMotion: boolean;
  onCursorMode: (mode: CursorMode) => void;
}

const CAPSULES: { id: CapsuleFilter; label: string; word: string; accent: string; description: string }[] = [
  { id: 'all', label: 'ALL PIECES', word: 'THE COLLECTION', accent: '#55514A', description: 'Every silhouette, one suspended archive.' },
  { id: 'nocturne', label: '01 NOCTURNE', word: 'NOCTURNE', accent: '#A52B37', description: 'Obsidian jersey and crimson detailing.' },
  { id: 'cote', label: '02 CÔTE', word: 'CÔTE', accent: '#557D97', description: 'Resort shirting and quiet maritime colour.' },
  { id: 'kyoto', label: '03 KYOTO', word: 'KYOTO', accent: '#537267', description: 'Ink, indigo and considered utility.' },
];

const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'tees', label: 'Tees' },
  { id: 'hoodies', label: 'Hoodies' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'bottoms', label: 'Bottoms' },
  { id: 'accessories', label: 'Accessories' },
];

export const CollectionShowcase: React.FC<CollectionShowcaseProps> = ({
  onSelectProduct,
  onQuickAdd,
  reducedMotion,
  onCursorMode,
}) => {
  const [capsule, setCapsule] = useState<CapsuleFilter>('all');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [query, setQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('featured');
  const [activeIndex, setActiveIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [addedSize, setAddedSize] = useState<GarmentSize | null>(null);
  const [stageWidth, setStageWidth] = useState(1000);
  const sectionRef = useRef<HTMLElement>(null);
  const stageElementRef = useRef<HTMLDivElement | null>(null);
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const ignoreClickUntil = useRef(0);
  const wheelLastChange = useRef(0);
  const wheelDistance = useRef(0);
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ['start end', 'end start'] });
  const wordmarkY = useTransform(scrollYProgress, [0, 1], [36, -36]);

  const stageRef = useCallback((node: HTMLDivElement | null) => {
    stageElementRef.current = node;
    if (!node) return;
    const resize = new ResizeObserver(([entry]) => setStageWidth(entry.contentRect.width));
    resize.observe(node);
    return () => resize.disconnect();
  }, []);

  const items = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    const matches = WARDROBE_ITEMS.filter((item) =>
      (capsule === 'all' || item.capsule === capsule) &&
      (category === 'all' || item.category === category) &&
      (!needle || `${item.name} ${item.colorway} ${item.product.collection} ${item.product.description}`.toLocaleLowerCase().includes(needle))
    );
    if (sortOrder === 'price-low') matches.sort((a, b) => a.price - b.price);
    if (sortOrder === 'price-high') matches.sort((a, b) => b.price - a.price);
    if (sortOrder === 'name') matches.sort((a, b) => a.name.localeCompare(b.name));
    return matches;
  }, [capsule, category, query, sortOrder]);
  const visibleProducts = useMemo(() => items.map((item) => item.product), [items]);
  const current = items[Math.min(activeIndex, Math.max(0, items.length - 1))];
  const activeCapsule = CAPSULES.find((entry) => entry.id === capsule) ?? CAPSULES[0];
  const step = stageWidth < 640 ? 205 : stageWidth < 1024 ? 270 : 330;

  useEffect(() => {
    const stage = stageElementRef.current;
    if (!stage) return;
    const onWheel = (event: WheelEvent) => {
      // Keep vertical wheel scrolling for the page; lateral trackpad motion browses the rail.
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY) * 1.2 || items.length < 2) return;
      event.preventDefault();
      wheelDistance.current += event.deltaX;
      const now = performance.now();
      if (Math.abs(wheelDistance.current) < 45 || now - wheelLastChange.current < 280) return;
      setActiveIndex((index) => Math.max(0, Math.min(items.length - 1, index + Math.sign(wheelDistance.current))));
      setFlipped(false);
      setAddedSize(null);
      wheelDistance.current = 0;
      wheelLastChange.current = now;
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [items.length]);

  const selectFilter = (nextCapsule: CapsuleFilter, nextCategory: CategoryFilter) => {
    setCapsule(nextCapsule);
    setCategory(nextCategory);
    setActiveIndex(0);
    setFlipped(false);
    setAddedSize(null);
    wheelDistance.current = 0;
  };

  const resetPosition = () => {
    setActiveIndex(0);
    setFlipped(false);
    setAddedSize(null);
    wheelDistance.current = 0;
  };

  const goTo = (index: number) => {
    setActiveIndex(Math.max(0, Math.min(items.length - 1, index)));
    setFlipped(false);
    setAddedSize(null);
  };

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStart.current) return;
    const dx = event.clientX - pointerStart.current.x;
    const dy = event.clientY - pointerStart.current.y;
    pointerStart.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      ignoreClickUntil.current = performance.now() + 250;
      goTo(activeIndex + (dx < 0 ? 1 : -1));
    }
  };

  const addSize = (size: GarmentSize) => {
    if (!current) return;
    onQuickAdd(current.product, size);
    setAddedSize(size);
  };

  return (
    <section ref={sectionRef} data-cursor-surface="light" className="relative bg-[#E9E6DF] text-[#171715] pt-36 sm:pt-32 pb-16 sm:pb-24 overflow-hidden">
      <div className="max-w-[1600px] mx-auto px-5 sm:px-9 lg:px-12">
        <motion.div initial={reducedMotion ? false : { opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.25 }} transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }} className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 border-b border-[#171715]/15 pb-7">
          <div>
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.28em] text-[#716C64]">THREAD THEORY / THE COMPLETE EDIT</p>
            <h2 className="mt-3 font-expanded font-semibold text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.92] tracking-tight uppercase">The Collection<span className="text-[#A52B37]">.</span></h2>
            <p className="mt-4 max-w-xl text-sm sm:text-base text-[#625E57]">A full wardrobe on the rail. Choose a capsule, move through the pieces, and discover each silhouette up close.</p>
          </div>
          <div role="tablist" aria-label="Collection capsules" className="flex max-w-full overflow-x-auto no-scrollbar gap-1 rounded-full border border-[#171715]/15 bg-white/55 p-1 self-start">
            {CAPSULES.map((entry) => (
              <button key={entry.id} type="button" role="tab" aria-selected={capsule === entry.id} onClick={() => selectFilter(entry.id, category)}
                className={`shrink-0 rounded-full px-3.5 py-2.5 font-mono-tech text-[10px] uppercase tracking-[0.12em] transition-colors ${capsule === entry.id ? 'bg-[#171715] text-[#F4F1EA]' : 'text-[#514D47] hover:bg-white'}`}>
                {entry.label}
              </button>
            ))}
          </div>
        </motion.div>

        <div className="mt-5 flex items-center gap-2 overflow-x-auto no-scrollbar" aria-label="Filter collection by garment type">
          {CATEGORIES.map((entry) => (
            <button key={entry.id} type="button" aria-pressed={category === entry.id} onClick={() => selectFilter(capsule, entry.id)}
              className={`shrink-0 px-4 py-2 rounded-full border font-mono-tech text-[10px] uppercase tracking-[0.15em] transition-colors ${category === entry.id ? 'border-[#171715] bg-[#171715] text-white' : 'border-[#171715]/18 text-[#514D47] hover:border-[#171715]/55'}`}>
              {entry.label}
            </button>
          ))}
          <span className="ml-auto shrink-0 font-mono-tech text-[10px] tracking-[0.18em] text-[#777169]">{String(items.length).padStart(2, '0')} PIECES</span>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row gap-3 sm:items-center">
          <label className="relative flex-1 max-w-xl">
            <span className="sr-only">Search the collection</span>
            <Search size={16} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-[#777169]" />
            <input type="search" value={query} onChange={(event) => { setQuery(event.target.value); resetPosition(); }}
              placeholder="Search pieces, colours or fabrics" className="w-full rounded-full border border-[#171715]/20 bg-white/60 py-3 pl-11 pr-4 text-sm outline-none focus:border-[#171715]" />
          </label>
          <label className="flex items-center gap-3 font-mono-tech text-[10px] uppercase tracking-[0.15em] text-[#625E57]">
            Sort by
            <select value={sortOrder} onChange={(event) => { setSortOrder(event.target.value as SortOrder); resetPosition(); }}
              className="min-h-11 rounded-full border border-[#171715]/20 bg-white/60 px-4 text-xs text-[#171715] focus:border-[#171715]">
              <option value="featured">Featured</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="name">Name: A to Z</option>
            </select>
          </label>
        </div>

        <div ref={stageRef} onPointerDown={(event) => { pointerStart.current = { x: event.clientX, y: event.clientY }; }} onPointerUp={onPointerUp} onPointerCancel={() => { pointerStart.current = null; }}
          className="relative mt-5 h-[min(78svh,760px)] min-h-[540px] overflow-hidden border border-[#171715]/15 bg-[#F2EFE9] select-none touch-pan-y"
          style={{ background: 'radial-gradient(ellipse 72% 80% at 50% 42%, #FCFAF5 0%, #EAE6DD 70%, #D7D0C5 100%)' }}>
          <div aria-hidden="true" className="pointer-events-none absolute inset-4 border border-[#171715]/[0.07]" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[#171715]/[0.05]" />
          <div aria-hidden="true" className="pointer-events-none absolute top-0 left-[18%] h-[20%] w-[3px] chrome-rod" />
          <div aria-hidden="true" className="pointer-events-none absolute top-0 right-[18%] h-[20%] w-[3px] chrome-rod" />
          <motion.div aria-hidden="true" initial={reducedMotion ? false : { scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: reducedMotion ? 0 : 1.1, ease: [0.16, 1, 0.3, 1] }} style={{ transformOrigin: 'left center' }} className="pointer-events-none absolute top-[20%] inset-x-0 h-[7px] chrome-rail" />
          <motion.div aria-hidden="true" style={{ y: reducedMotion ? 0 : wordmarkY }} className="pointer-events-none absolute inset-x-0 top-[31%] text-center font-expanded font-bold uppercase leading-none tracking-[-0.07em] text-[clamp(6rem,16vw,17rem)] text-[#171715]/[0.045] whitespace-nowrap overflow-hidden">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span key={activeCapsule.id} initial={reducedMotion ? false : { opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -22 }} transition={{ duration: reducedMotion ? 0 : 0.4, ease: [0.16, 1, 0.3, 1] }} className="block">{activeCapsule.word}</motion.span>
            </AnimatePresence>
          </motion.div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={activeCapsule.id} aria-hidden="true" initial={{ opacity: 0 }} animate={{ opacity: 0.12 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.55 }} className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(ellipse 42% 55% at 50% 45%, ${activeCapsule.accent} 0%, transparent 100%)` }} />
          </AnimatePresence>

          <div className="absolute top-5 left-5 sm:top-8 sm:left-9 z-20 max-w-[230px] pointer-events-none">
            <p className="font-mono-tech text-[10px] uppercase tracking-[0.21em] text-[#777169]">{activeCapsule.label} / SEASON 01</p>
            <p className="mt-1 hidden sm:block text-xs text-[#777169]">{activeCapsule.description}</p>
          </div>

          {items.length === 0 ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-8">
              <p className="font-expanded text-3xl font-semibold">No matching pieces.</p>
              <button type="button" onClick={() => { setQuery(''); setSortOrder('featured'); selectFilter('all', 'all'); }} className="mt-4 border-b border-[#171715] pb-1 font-mono-tech text-xs uppercase tracking-widest">Clear search and filters</button>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {items.map((item, index) => {
              const offset = index - activeIndex;
              if (Math.abs(offset) > 2) return null;
              const centered = offset === 0;
              const side = centered && flipped ? 'back' : 'front';
              return (
                <motion.button key={item.id} type="button" aria-label={`Inspect ${item.name}, $${item.price}`}
                  onClick={() => { if (performance.now() < ignoreClickUntil.current) return; centered ? onSelectProduct(item.product, visibleProducts) : goTo(index); }}
                  onPointerEnter={() => onCursorMode('view')} onPointerLeave={() => onCursorMode('default')}
                  initial={reducedMotion ? false : { x: offset * step, y: 45, scale: 0.84, opacity: 0 }}
                  animate={{ x: offset * step, y: centered ? 0 : 24, scale: centered ? 1 : 0.82, rotate: centered ? 0 : offset < 0 ? -3 : 3, opacity: Math.abs(offset) === 2 ? 0.24 : centered ? 1 : 0.62 }}
                  exit={{ opacity: 0, scale: 0.7, y: 52 }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 180, damping: 27, mass: 0.9, opacity: { duration: 0.3 } }}
                  className="absolute top-[22%] left-1/2 w-[240px] sm:w-[310px] h-[54%] z-10 focus-visible:outline-2 focus-visible:outline-[#171715]"
                  style={{ marginLeft: stageWidth < 640 ? -120 : -155, zIndex: 10 - Math.abs(offset), perspective: 900, willChange: 'transform' }}>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img key={side} src={side === 'front' ? item.frontTex : item.backTex} alt={`${item.name} ${side} view`} draggable={false} loading={Math.abs(offset) > 1 ? 'lazy' : 'eager'}
                      initial={reducedMotion ? false : { opacity: 0, rotateY: -55 }} animate={{ opacity: 1, rotateY: 0 }} exit={{ opacity: 0, rotateY: 55 }} transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.2, 0.8, 0.2, 1] }}
                      className="w-full h-full object-contain drop-shadow-[0_24px_24px_rgba(25,22,19,0.25)]" />
                  </AnimatePresence>
                </motion.button>
              );
              })}
            </AnimatePresence>
          )}

          <div className="absolute inset-x-0 bottom-0 z-20 border-t border-[#171715]/12 bg-[#F5F2EC]/90 px-5 sm:px-8 py-4 sm:py-5">
            <div aria-hidden="true" className="absolute top-0 left-0 right-0 h-[2px] bg-[#171715]/[0.07]">
              <motion.div animate={{ scaleX: items.length ? (activeIndex + 1) / items.length : 0, backgroundColor: activeCapsule.accent }} transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 140, damping: 28 }} style={{ transformOrigin: 'left center' }} className="h-full w-full" />
            </div>
            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
              <AnimatePresence mode="wait" initial={false}>
              <motion.div key={current?.id ?? 'empty'} initial={reducedMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.16, 1, 0.3, 1] }} className="min-w-0">
                <p className="font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#777169]">{items.length ? `${String(activeIndex + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}` : '00 / 00'} &nbsp;·&nbsp; {current?.product.collection ?? activeCapsule.label}</p>
                <h3 className="mt-1 font-expanded text-xl sm:text-3xl font-semibold tracking-tight truncate">{current?.name ?? 'Explore another category'}</h3>
                {current && <p className="mt-1 text-xs sm:text-sm text-[#706B64] truncate">{current.colorway} <span className="mx-2">·</span> ${current.price}</p>}
              </motion.div>
              </AnimatePresence>
              <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                {current && <button type="button" onClick={() => setFlipped((value) => !value)} aria-label="Flip garment front or back" className="h-10 w-10 rounded-full border border-[#171715]/20 flex items-center justify-center hover:bg-white"><RotateCw size={16} /></button>}
                <button type="button" onClick={() => goTo(activeIndex - 1)} disabled={activeIndex <= 0} aria-label="Previous piece" className="h-10 w-10 rounded-full border border-[#171715]/20 flex items-center justify-center hover:bg-white disabled:opacity-35"><ArrowLeft size={17} /></button>
                <button type="button" onClick={() => goTo(activeIndex + 1)} disabled={activeIndex >= items.length - 1} aria-label="Next piece" className="h-10 w-10 rounded-full border border-[#171715]/20 flex items-center justify-center hover:bg-white disabled:opacity-35"><ArrowRight size={17} /></button>
                {current && <button type="button" onClick={() => onSelectProduct(current.product, visibleProducts)} className="h-10 px-4 sm:px-5 rounded-full bg-[#171715] text-white font-mono-tech text-[10px] uppercase tracking-[0.13em] flex items-center gap-2 hover:bg-[#403B35]">Inspect <ArrowUpRight size={14} /></button>}
              </div>
            </div>
            {current && <div className="mt-3 pt-3 border-t border-[#171715]/10 flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="font-mono-tech text-[9px] uppercase tracking-[0.16em] text-[#777169] shrink-0 mr-1">Quick add size</span>
              {current.sizes.map((size) => <button key={size} type="button" onClick={() => addSize(size)} className={`h-8 min-w-9 px-2 rounded-full border font-mono-tech text-[10px] transition-colors ${addedSize === size ? 'bg-[#171715] text-white border-[#171715]' : 'border-[#171715]/20 hover:border-[#171715]'}`}>{addedSize === size ? '✓' : size}</button>)}
              <span className="ml-auto hidden sm:inline font-mono-tech text-[9px] uppercase tracking-[0.14em] text-[#8A847C] shrink-0">SWIPE OR TRACKPAD TO BROWSE · SCROLL DOWN TO CONTINUE</span>
            </div>}
          </div>
        </div>
      </div>
    </section>
  );
};
