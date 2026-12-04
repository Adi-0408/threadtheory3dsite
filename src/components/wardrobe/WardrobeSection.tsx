import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  WARDROBE_CAPSULES,
} from '../../config/wardrobeConfig';
import type { GarmentSize, Product } from '../../data/products';
import type { WardrobeCapsuleId } from '../../data/wardrobe';
import type { CursorMode } from '../Cursor';
import {
  WardrobeBottomFooter,
  WardrobeCapsuleInfoPanel,
  WardrobeFilterHeader,
} from './CapsuleOverlay';
import { useWardrobeStore } from './wardrobeStore';

const LazyWardrobeScene = lazy(() => import('./WardrobeScene'));
const LazyInspectionOverlay = lazy(() => import('./InspectionOverlay'));

interface WardrobeSectionProps {
  onSelectProduct: (product: Product) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
  onAddToBag: (product: Product, size: GarmentSize, quantity: number) => void;
  onScrollToY?: (y: number) => void;
  reducedMotion: boolean;
  onCursorMode: (mode: CursorMode) => void;
}

const MinimalWardrobeLoader: React.FC = () => (
  <div className="w-full h-full flex flex-col items-center justify-center bg-[#08080A] text-[#F4F1EA]">
    <div className="w-9 h-9 rounded-full border border-white/20 border-t-[#F4F1EA] animate-spin" />
    <span className="mt-4 font-mono-tech text-[10px] uppercase tracking-[0.24em] text-[#F4F1EA]/70">
      INITIALIZING 3D WARDROBE...
    </span>
  </div>
);

/**
 * Unified 3D Wardrobe Corridor section across phone, tablet, and desktop:
 * - Pinned 400vh 100svh/100dvh panel with top padding = navbar height + 24px (zero overlap)
 * - Filter chips, left editorial panel, counter below plinth, and inspect hint live strictly OUTSIDE the 3D stage
 */
export const WardrobeSection: React.FC<WardrobeSectionProps> = ({
  onSelectProduct,
  onQuickAdd,
  onAddToBag,
  onScrollToY,
  reducedMotion,
  onCursorMode,
}) => {
  void onSelectProduct;
  void onQuickAdd;

  const sectionRef = useRef<HTMLElement>(null);
  const pinnedStageRef = useRef<HTMLDivElement>(null);
  const closeInspectionTimerRef = useRef<number | null>(null);

  const [isOnScreen, setIsOnScreen] = useState(false);
  const [crossfadeOpacity, setCrossfadeOpacity] = useState(0);

  const activePill = useWardrobeStore((s) => s.activePill);
  const activeAlcoveIndex = useWardrobeStore((s) => s.activeAlcoveIndex);
  const inspectedItem = useWardrobeStore((s) => s.inspectedItem);
  const isClosingInspection = useWardrobeStore((s) => s.isClosingInspection);
  const pullFeedback = useWardrobeStore((s) => s.pullFeedback);
  const beginCloseInspection = useWardrobeStore((s) => s.beginCloseInspection);
  const finishCloseInspection = useWardrobeStore((s) => s.finishCloseInspection);

  useEffect(() => {
    useWardrobeStore.getState().setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const onResize = () => {
      useWardrobeStore.getState().refreshDeviceCaps();
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!reducedMotion) return;
    setCrossfadeOpacity(0.55);
    const id = window.setTimeout(() => setCrossfadeOpacity(0), 180);
    return () => window.clearTimeout(id);
  }, [reducedMotion, activeAlcoveIndex]);

  useEffect(() => {
    const stageEl = pinnedStageRef.current;
    if (!stageEl) return;

    const obs = new IntersectionObserver(
      ([entry]) => {
        setIsOnScreen(entry.isIntersecting);
        useWardrobeStore.getState().setIsOnScreen(entry.isIntersecting);
      },
      { rootMargin: '0px' }
    );
    obs.observe(stageEl);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (isOnScreen) {
      void import('./InspectionOverlay');
    }
  }, [isOnScreen]);

  useEffect(() => {
    return () => {
      if (closeInspectionTimerRef.current !== null) {
        window.clearTimeout(closeInspectionTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const stageEl = pinnedStageRef.current;
    if (!stageEl) return;

    const st = ScrollTrigger.create({
      trigger: stageEl,
      start: 'top top',
      end: 'bottom bottom',
      // Lenis and the camera already smooth the motion; another scrub tween adds lag.
      scrub: !reducedMotion,
      onUpdate: (self) => {
        useWardrobeStore.getState().setScrollProgressMilestone(self.progress);
      },
    });

    const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 180);
    return () => {
      window.clearTimeout(refreshTimer);
      st.kill();
    };
  }, [reducedMotion]);

  const handleSelectCapsulePill = useCallback(
    (pillId: 'all' | WardrobeCapsuleId) => {
      useWardrobeStore.getState().setActivePill(pillId);
      const stageEl = pinnedStageRef.current;
      if (!stageEl) return;

      const targetProgress =
        pillId === 'all'
          ? 0.99
          : pillId === 'nocturne'
          ? WARDROBE_CAPSULES[0].scrollTargetProgress
          : pillId === 'cote'
          ? WARDROBE_CAPSULES[1].scrollTargetProgress
          : WARDROBE_CAPSULES[2].scrollTargetProgress;

      const stageTopDoc = stageEl.getBoundingClientRect().top + window.scrollY;
      const scrollSpan = Math.max(1, stageEl.offsetHeight - window.innerHeight);
      const targetY = stageTopDoc + scrollSpan * targetProgress;

      if (onScrollToY) {
        onScrollToY(targetY);
      } else {
        window.scrollTo({ top: targetY, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [onScrollToY, reducedMotion]
  );

  const handleCloseInspection = useCallback(() => {
    beginCloseInspection();
    if (closeInspectionTimerRef.current !== null) {
      window.clearTimeout(closeInspectionTimerRef.current);
    }
    closeInspectionTimerRef.current = window.setTimeout(() => {
      finishCloseInspection();
      closeInspectionTimerRef.current = null;
    }, 200);
  }, [beginCloseInspection, finishCloseInspection]);

  return (
    <section
      ref={sectionRef}
      id="collection"
      data-cursor-surface="light"
      className="relative w-full bg-[#EFEDE8] text-[#141414] border-t border-[#141414]/12 pt-20 sm:pt-24 lg:pt-28"
    >
      {/* HTML Section Heading, Description & Capsule Filter Tabs */}
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 pb-8 sm:pb-10 lg:pb-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-8">
          <div>
            <p className="font-mono-tech text-[11px] uppercase tracking-[0.26em] text-[#63615C]">
              COLLECTION SHELVES · CAPSULES 01 — 03
            </p>
            <h2 className="mt-2.5 font-expanded text-3xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.03] tracking-tight">
              Curated Wardrobe Shelves.
            </h2>
            <p className="mt-2.5 text-sm sm:text-[15px] text-[#4F4D48] max-w-2xl">
              Scroll to traverse all three multi-tier obsidian wardrobe alcoves. Drag either brushed
              steel rail, tap to flip garments 180°, pull downward to detach into 360°, or explore
              plinth stacks and accessories below.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter collection capsules"
            className="max-w-full overflow-x-auto no-scrollbar inline-flex flex-nowrap items-center gap-1.5 p-1.5 rounded-full bg-white/75 border border-[#141414]/12 backdrop-blur-md self-start lg:self-end whitespace-nowrap"
          >
            {(
              [
                { id: 'all', label: 'ALL CAPSULES' },
                { id: 'nocturne', label: '01 NOCTURNE' },
                { id: 'cote', label: '02 CÔTE' },
                { id: 'kyoto', label: '03 KYOTO' },
              ] as const
            ).map((tab) => {
              const active = activePill === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => handleSelectCapsulePill(tab.id)}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== 'touch') onCursorMode('pointer');
                  }}
                  onPointerLeave={(e) => {
                    if (e.pointerType !== 'touch') onCursorMode('default');
                  }}
                  className={`relative min-h-[44px] px-3.5 py-2 rounded-full font-mono-tech text-[10px] uppercase tracking-[0.15em] transition-colors shrink-0 ${
                    active ? 'text-[#EFEDE8]' : 'text-[#141414]/72 hover:text-[#141414]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="wardrobe-capsule-pill"
                      transition={
                        reducedMotion
                          ? { duration: 0.08 }
                          : { type: 'spring', stiffness: 360, damping: 32 }
                      }
                      className="absolute inset-0 rounded-full bg-[#141414]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Unified Pinned 400vh Stage: Top Padding = Navbar Height + 24px (zero overlap) */}
      <div ref={pinnedStageRef} data-cursor-surface="dark" className="relative w-full h-[400vh] bg-[#08080A]">
        <div
          className="sticky top-0 w-full overflow-hidden flex flex-col bg-[#08080A] pt-[118px] md:pt-[86px]"
          style={{ height: '100svh', minHeight: '100dvh', maxHeight: '100svh', contain: 'layout paint' }}
        >
          {/* Row 1 (Outside 3D stage): Category Filter Chips */}
          <WardrobeFilterHeader onCursorMode={onCursorMode} />

          {/* Row 2: Grid-Aligned Editorial Panel + Full-Height Framed 3D Wardrobe Stage */}
          <div className="flex-1 min-h-0 w-full max-w-[1680px] mx-auto flex flex-col md:flex-row gap-2 md:gap-0 lg:gap-4">
            <WardrobeCapsuleInfoPanel onCursorMode={onCursorMode} />

            {/* Dedicated 3D Showroom Canvas (ZERO HTML UI overlapping inside!) */}
            <div className="relative flex-1 min-h-0 overflow-hidden">
              <Suspense fallback={<MinimalWardrobeLoader />}>
                <LazyWardrobeScene
                  isOnScreen={isOnScreen}
                  isModalOpen={Boolean(inspectedItem)}
                  onCursorMode={onCursorMode}
                />
              </Suspense>

              {reducedMotion && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-15 bg-[#08080A] transition-opacity duration-200"
                  style={{ opacity: crossfadeOpacity }}
                />
              )}

              {/* Subtle Atmospheric Film Grain */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-10 opacity-[0.03] mix-blend-overlay"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")",
                }}
              />
            </div>
          </div>

          {/* Row 3 (Outside 3D stage, below plinth): 05 / 09 Counter & Inspect Prompt */}
          <WardrobeBottomFooter />

          {pullFeedback.active && pullFeedback.item && (
            <div className="pointer-events-none absolute bottom-14 left-1/2 -translate-x-1/2 z-30">
                <div
                className={`px-4 py-2 rounded-full border font-mono-tech text-[10px] uppercase tracking-[0.2em] shadow-2xl transition-colors whitespace-nowrap ${
                  pullFeedback.readyToDetach
                    ? 'bg-emerald-500 text-white border-emerald-300'
                    : 'bg-[#101014]/88 text-[#F4F1EA] border-white/25'
                }`}
              >
                {pullFeedback.readyToDetach
                  ? `RELEASE TO INSPECT · ${pullFeedback.item.name}`
                  : `PULL DOWN (${Math.round(pullFeedback.progress * 100)}%)`}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 360 Inspection Modal */}
      {inspectedItem && (
        <div
          key={inspectedItem.id}
          role="dialog"
          aria-modal="true"
          aria-label={`${inspectedItem.name} 360 wardrobe inspection`}
          data-cursor-surface="dark"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              handleCloseInspection();
            }
          }}
          className={`fixed inset-0 z-[60] flex items-end lg:items-center justify-center p-0 sm:p-4 lg:p-8 bg-[#070709]/90 text-[#F4F1EA] transition-opacity duration-200 ${
            isClosingInspection ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          <Suspense fallback={null}>
            <LazyInspectionOverlay
              item={inspectedItem}
              onClose={handleCloseInspection}
              onAddToBag={onAddToBag}
              onCursorMode={onCursorMode}
            />
          </Suspense>
        </div>
      )}
    </section>
  );
};
