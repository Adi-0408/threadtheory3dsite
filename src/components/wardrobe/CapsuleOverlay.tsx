import React, { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowDown, ArrowUpRight, ChevronDown, ChevronUp } from 'lucide-react';
import { WARDROBE_CAPSULES } from '../../config/wardrobeConfig';
import {
  getWardrobeItemsByCapsule,
  WardrobeFilterCategory,
  WardrobeItem,
} from '../../data/wardrobe';
import type { CursorMode } from '../Cursor';
import { useWardrobeStore } from './wardrobeStore';

const FILTER_OPTIONS: Array<{ id: WardrobeFilterCategory; label: string }> = [
  { id: 'all', label: 'ALL' },
  { id: 'tees', label: 'TEES' },
  { id: 'hoodies', label: 'HOODIES' },
  { id: 'outerwear', label: 'OUTERWEAR' },
  { id: 'bottoms', label: 'BOTTOMS' },
  { id: 'accessories', label: 'ACCESSORIES' },
];

/**
 * Top filter chip bar placed strictly OUTSIDE and ABOVE the 3D rail & garments on all devices.
 */
export const WardrobeFilterHeader: React.FC<{ onCursorMode: (mode: CursorMode) => void }> = ({
  onCursorMode,
}) => {
  const activeFilter = useWardrobeStore((s) => s.activeFilter);
  const setActiveFilter = useWardrobeStore((s) => s.setActiveFilter);

  return (
    <div className="shrink-0 w-full max-w-[1680px] mx-auto px-3 sm:px-6 lg:px-10 pb-2 sm:pb-3 flex items-center justify-between gap-2 z-20">
      <div
        role="group"
        aria-label="Filter wardrobe categories"
        className="pointer-events-auto max-w-full overflow-x-auto no-scrollbar inline-flex flex-nowrap items-center gap-1 p-1 rounded-full border border-white/14 bg-[#0A0A0C]/85 backdrop-blur-xl shadow-lg whitespace-nowrap"
      >
        {FILTER_OPTIONS.map((opt) => {
          const active = activeFilter === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              onClick={() => setActiveFilter(opt.id)}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') onCursorMode('pointer');
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') onCursorMode('default');
              }}
              className={`min-h-[38px] sm:min-h-[40px] px-3 sm:px-3.5 py-1.5 rounded-full font-mono-tech text-[9.5px] sm:text-[10px] uppercase tracking-[0.14em] transition-colors shrink-0 ${
                active
                  ? 'bg-[#F4F1EA] text-[#141414] font-semibold'
                  : 'text-[#F4F1EA]/75 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Grid-aligned Capsule Editorial Info Panel placed cleanly OUTSIDE the 3D alcove stage:
 * - Portrait (<lg): sits compactly in flow above the flex-1 3D canvas with More/Less toggle
 * - Desktop (>=lg): occupies dedicated left column alongside the 3D viewport so ZERO garments are clipped or overlapped.
 */
export const WardrobeCapsuleInfoPanel: React.FC<{ onCursorMode: (mode: CursorMode) => void }> = ({
  onCursorMode,
}) => {
  const activeAlcoveIndex = useWardrobeStore((s) => s.activeAlcoveIndex);
  const activePill = useWardrobeStore((s) => s.activePill);
  const activeFilter = useWardrobeStore((s) => s.activeFilter);
  const openInspection = useWardrobeStore((s) => s.openInspection);

  const [copyExpanded, setCopyExpanded] = useState(false);
  const capsule = WARDROBE_CAPSULES[activeAlcoveIndex] ?? WARDROBE_CAPSULES[0];
  const cardTextRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCopyExpanded(false);
    const el = cardTextRef.current;
    if (!el) return;
    const targets = el.querySelectorAll('.cap-stagger');
    if (targets.length === 0) return;

    const rm = useWardrobeStore.getState().runtime.reducedMotion;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        { opacity: 0, y: rm ? 0 : 16 },
        {
          opacity: 1,
          y: 0,
          duration: rm ? 0.16 : 0.44,
          stagger: rm ? 0 : 0.05,
          ease: 'power3.out',
          overwrite: true,
        }
      );
    }, cardTextRef);

    return () => ctx.revert();
  }, [capsule.id]);

  const visibleItems: WardrobeItem[] = useMemo(() => {
    const all = getWardrobeItemsByCapsule(capsule.id);
    if (activeFilter === 'all') return all;
    return all.filter((i) => i.category === activeFilter);
  }, [capsule.id, activeFilter]);

  const hideOnPanorama = activePill === 'all';

  if (hideOnPanorama) {
    return null;
  }

  return (
    <aside className="shrink-0 w-full md:w-[270px] lg:w-[350px] xl:w-[410px] px-3 sm:px-6 md:pl-5 md:pr-0 lg:pl-10 flex items-center z-20">
      <div
        ref={cardTextRef}
        className="pointer-events-auto w-full rounded-2xl border border-white/12 bg-[#0C0C0F]/92 p-3.5 sm:p-5 md:p-4 lg:p-6 text-[#F4F1EA] shadow-2xl flex flex-col justify-between"
      >
        <div>
          <div className="cap-stagger flex flex-wrap items-center gap-2 font-mono-tech text-[9.5px] sm:text-[10px] uppercase tracking-[0.2em]">
            <span
              className="px-2.5 py-0.5 rounded-full border whitespace-nowrap"
              style={{
                borderColor: `${capsule.palette.accentColor}66`,
                color: capsule.palette.accentColor,
              }}
            >
              {capsule.badge}
            </span>
            <span className="hidden sm:inline text-[#F4F1EA]/65">
              {capsule.dropLine}
            </span>
          </div>

          <h3 className="cap-stagger mt-1.5 sm:mt-3 font-expanded text-lg sm:text-2xl lg:text-[28px] font-semibold tracking-tight leading-[1.08]">
            {capsule.title}
          </h3>

          <p className="cap-stagger hidden md:block mt-1.5 font-mono-tech text-[9.5px] uppercase tracking-[0.18em] text-[#F4F1EA]/60">
            {capsule.gsmLine}
          </p>

          <div className="cap-stagger mt-1.5 lg:mt-3">
            <p
              className={`text-xs sm:text-[13px] leading-relaxed text-[#F4F1EA]/78 md:line-clamp-4 ${
                copyExpanded ? '' : 'line-clamp-1 md:line-clamp-4'
              }`}
            >
              {capsule.description}
            </p>
            <button
              type="button"
              onClick={() => setCopyExpanded((prev) => !prev)}
              className="md:hidden mt-1 inline-flex items-center gap-1 min-h-[32px] font-mono-tech text-[9.5px] uppercase tracking-[0.16em] text-[#F4F1EA]/80 hover:text-white"
            >
              <span>{copyExpanded ? 'Less' : 'More'}</span>
              {copyExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          </div>
        </div>

        <div className="cap-stagger mt-2 lg:mt-4 pt-2 lg:pt-3 border-t border-white/12">
          <div className="flex flex-nowrap md:grid md:grid-cols-1 lg:grid-cols-2 gap-1.5 overflow-x-auto no-scrollbar">
            {visibleItems.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openInspection(item)}
                onPointerEnter={(e) => {
                  if (e.pointerType !== 'touch') onCursorMode('pointer');
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType !== 'touch') onCursorMode('default');
                }}
                className="inline-flex items-center justify-between gap-1 min-h-[36px] sm:min-h-[40px] px-3 py-1 rounded-full border border-white/16 bg-white/[0.06] hover:bg-[#F4F1EA] hover:text-[#141414] focus-visible:ring-2 focus-visible:ring-white font-mono-tech text-[9px] uppercase tracking-[0.1em] transition-colors shrink-0"
              >
                <span className="truncate max-w-[140px]">{item.name}</span>
                <ArrowUpRight className="w-3 h-3 shrink-0" />
              </button>
            ))}
          </div>

          <div className="hidden md:flex mt-3 items-center gap-2 font-mono-tech text-[8.5px] uppercase tracking-[0.18em] text-[#F4F1EA]/55">
            <ArrowDown className="w-3 h-3 shrink-0" />
            <span>Drag rails · Tap to flip · Pull down 120px to inspect</span>
          </div>
        </div>
      </div>
    </aside>
  );
};

/**
 * Bottom padding bar strictly OUTSIDE and BELOW the 3D plinth:
 * - Centered "05 / 09" counter below plinth on all viewports
 * - Bottom-right "CLICK OR PULL TO INSPECT" prompt inside padding
 */
export const WardrobeBottomFooter: React.FC = () => {
  const activeAlcoveIndex = useWardrobeStore((s) => s.activeAlcoveIndex);
  const activeFilter = useWardrobeStore((s) => s.activeFilter);
  const railCounterText = useWardrobeStore((s) => s.railCounterText);

  const capsule = WARDROBE_CAPSULES[activeAlcoveIndex] ?? WARDROBE_CAPSULES[0];

  const pieceCount = useMemo(() => {
    const all = getWardrobeItemsByCapsule(capsule.id);
    if (activeFilter === 'all') return all.length;
    return all.filter((i) => i.category === activeFilter).length;
  }, [capsule.id, activeFilter]);

  return (
    <div className="shrink-0 w-full max-w-[1680px] mx-auto px-3 sm:px-6 lg:px-10 pt-2 pb-3 sm:pb-4 flex items-center justify-between gap-2 z-20">
      <div className="flex items-center gap-2 font-mono-tech text-[9.5px] uppercase tracking-[0.18em] text-[#F4F1EA]/55 min-w-[90px] sm:min-w-[160px]">
        <span>{capsule.word}</span>
        <span className="text-[#F4F1EA]/30">·</span>
        <span className="hidden sm:inline">{pieceCount} PIECES</span>
      </div>

      <div
        aria-live="polite"
        className="px-3.5 py-1 rounded-full border border-white/15 bg-[#0A0A0C]/85 backdrop-blur-md font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#F4F1EA]"
      >
        {railCounterText}
      </div>

      <div className="font-mono-tech text-[8.5px] sm:text-[9.5px] uppercase tracking-[0.18em] text-[#F4F1EA]/55 min-w-[120px] sm:min-w-[180px] text-right">
        CLICK OR PULL TO INSPECT
      </div>
    </div>
  );
};
