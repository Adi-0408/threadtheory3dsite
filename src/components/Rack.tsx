import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import { GarmentSize, Product } from '../data/products';
import { FlippableGarment } from './FlippableGarment';
import { CursorMode } from './Cursor';

interface RackProps {
  products: Product[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onSelectProduct: (product: Product, index: number) => void;
  onQuickAdd: (product: Product, size: GarmentSize) => void;
  showNewBadge: boolean;
  rackFilter: 'new' | 'all';
  onToggleRackFilter: (filter: 'new' | 'all') => void;
  isPaused: boolean;
  introPhase: 'logo' | 'rail' | 'hangers' | 'wordmark' | 'done';
  reducedMotion: boolean;
  onCursorMode: (mode: CursorMode) => void;
  onScrollToCollection: () => void;
}

const DESKTOP_SPACING = 390;
const TABLET_SPACING = 330;
const MOBILE_SPACING = 285;
const MAX_SWAY_DEG = 20;

export const Rack: React.FC<RackProps> = ({
  products,
  activeIndex,
  onActiveIndexChange,
  onSelectProduct,
  onQuickAdd,
  showNewBadge,
  rackFilter,
  onToggleRackFilter,
  isPaused,
  introPhase,
  reducedMotion,
  onCursorMode,
  onScrollToCollection,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLDivElement>(null);
  const depthRefs = useRef<(HTMLDivElement | null)[]>([]);
  const swayRefs = useRef<(HTMLDivElement | null)[]>([]);

  const [spacing, setSpacing] = useState(DESKTOP_SPACING);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileFlippedId, setMobileFlippedId] = useState<string | null>(null);
  const [quickAddedKey, setQuickAddedKey] = useState<string | null>(null);

  // Physics mutable refs for zero-re-render 60-120fps loop
  const physRef = useRef({
    x: -activeIndex * DESKTOP_SPACING,
    targetX: -activeIndex * DESKTOP_SPACING,
    vx: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartRackX: 0,
    lastPointerX: 0,
    lastPointerTime: 0,
    dragMovedDist: 0,
    swayAngles: products.map(() => 0),
    swayVels: products.map(() => 0),
    lastXForSway: -activeIndex * DESKTOP_SPACING,
    snappedIndex: activeIndex,
    lastReportedIndex: activeIndex,
    wheelSnapTimer: 0 as number | undefined,
  });

  // Responsive garment spacing
  useEffect(() => {
    const updateSpacing = () => {
      const w = window.innerWidth;
      if (w < 640) setSpacing(MOBILE_SPACING);
      else if (w < 1024) setSpacing(TABLET_SPACING);
      else setSpacing(DESKTOP_SPACING);
    };
    updateSpacing();
    window.addEventListener('resize', updateSpacing);
    return () => window.removeEventListener('resize', updateSpacing);
  }, []);

  // Re-sync physics arrays if filtered product list changes (Collection <-> New Arrivals)
  useEffect(() => {
    const p = physRef.current;
    const clampedIdx = Math.min(activeIndex, Math.max(0, products.length - 1));
    p.targetX = -clampedIdx * spacing;
    p.x = -clampedIdx * spacing;
    p.lastXForSway = p.x;
    p.vx = 0;
    p.snappedIndex = clampedIdx;
    p.lastReportedIndex = clampedIdx;
    p.swayAngles = products.map(() => 0);
    p.swayVels = products.map(() => 0);
  }, [products, spacing]);

  // Sync external activeIndex changes (e.g. from ProductView prev/next arrows or returning)
  useEffect(() => {
    const p = physRef.current;
    if (!p.isDragging && p.lastReportedIndex !== activeIndex) {
      p.lastReportedIndex = activeIndex;
      p.snappedIndex = activeIndex;
      p.targetX = -activeIndex * spacing;
      p.vx = 0;
    }
  }, [activeIndex, spacing]);

  const minX = useMemo(() => -(Math.max(0, products.length - 1) * spacing), [products.length, spacing]);
  const maxX = 0;

  const snapToNearest = useCallback(() => {
    const p = physRef.current;
    const rawIdx = Math.round(-p.x / spacing);
    const clamped = Math.max(0, Math.min(products.length - 1, rawIdx));
    p.snappedIndex = clamped;
    p.lastReportedIndex = clamped;
    p.targetX = -clamped * spacing;
    onActiveIndexChange(clamped);
  }, [products.length, spacing, onActiveIndexChange]);

  const goToIndex = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(products.length - 1, nextIdx));
      const p = physRef.current;
      p.snappedIndex = clamped;
      p.lastReportedIndex = clamped;
      p.targetX = -clamped * spacing;
      p.vx = 0;
      onActiveIndexChange(clamped);
    },
    [products.length, spacing, onActiveIndexChange]
  );

  // Trigger initial landing sway when hangers drop in
  useEffect(() => {
    if (introPhase === 'hangers' && !reducedMotion) {
      const p = physRef.current;
      p.swayVels = products.map((_, i) => (i % 2 === 0 ? 48 : -44));
    }
  }, [introPhase, products, reducedMotion]);

  // Main 60fps physics loop (spring rack + inertia + clamped pendulum sway)
  useEffect(() => {
    if (isPaused) return;

    let rafId = 0;
    let inView = false;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.035, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;
      const p = physRef.current;

      if (!p.isDragging) {
        if (Math.abs(p.vx) > 8) {
          // Silky momentum coasting with smooth exponential decay
          p.x += p.vx * dt;
          const decay = Math.pow(0.08, dt);
          p.vx *= decay;

          // Smooth rubber-band edge clamping during coast
          if (p.x > maxX) {
            p.x = maxX + (p.x - maxX) * 0.78;
            p.vx *= 0.5;
          } else if (p.x < minX) {
            p.x = minX + (p.x - minX) * 0.78;
            p.vx *= 0.5;
          }

          const nearest = Math.max(0, Math.min(products.length - 1, Math.round(-p.x / spacing)));
          p.targetX = -nearest * spacing;
          if (nearest !== p.lastReportedIndex) {
            p.lastReportedIndex = nearest;
            onActiveIndexChange(nearest);
          }
          if (Math.abs(p.vx) <= 52) {
            p.vx = 0;
            p.snappedIndex = nearest;
          }
        } else {
          // Fluid damped spring settle to targetX
          const stiffness = reducedMotion ? 260 : 98;
          const damping = reducedMotion ? 32 : 15.5;
          const disp = p.targetX - p.x;
          const accel = disp * stiffness - p.vx * damping;
          p.vx += accel * dt;
          p.x += p.vx * dt;
          if (Math.abs(disp) < 0.2 && Math.abs(p.vx) < 0.4) {
            p.x = p.targetX;
            p.vx = 0;
          }
        }
      } else {
        const liveNearest = Math.max(0, Math.min(products.length - 1, Math.round(-p.x / spacing)));
        if (liveNearest !== p.lastReportedIndex) {
          p.lastReportedIndex = liveNearest;
          onActiveIndexChange(liveNearest);
        }
      }

      // Compute rack horizontal velocity for garment pendulum torque
      const rackDx = p.x - p.lastXForSway;
      const instantVel = rackDx / dt;
      p.lastXForSway = p.x;

      const centerFloat = -p.x / spacing;

      for (let i = 0; i < products.length; i++) {
        if (reducedMotion) {
          p.swayAngles[i] = 0;
          p.swayVels[i] = 0;
        } else {
          // Fluid damped harmonic pendulum around hanger hook
          const phaseFactor = 1 + (i % 3) * 0.06;
          const driveTorque = Math.max(-1800, Math.min(1800, instantVel * 1.15 * phaseFactor));
          const springK = 96;
          const dampC = 6.8;
          const ang = p.swayAngles[i] ?? 0;
          const vel = p.swayVels[i] ?? 0;

          const angAccel = -springK * ang - dampC * vel + driveTorque * 0.48;
          let nextVel = vel + angAccel * dt;
          let nextAng = ang + nextVel * dt;

          // Strictly clamp sway angle so fast flicks NEVER flip garments upside down
          if (nextAng > MAX_SWAY_DEG) {
            nextAng = MAX_SWAY_DEG;
            if (nextVel > 0) nextVel *= -0.25;
          } else if (nextAng < -MAX_SWAY_DEG) {
            nextAng = -MAX_SWAY_DEG;
            if (nextVel < 0) nextVel *= -0.25;
          }

          if (Math.abs(nextAng) < 0.03 && Math.abs(nextVel) < 0.12 && Math.abs(instantVel) < 1.5) {
            nextAng = 0;
            nextVel = 0;
          }

          p.swayAngles[i] = nextAng;
          p.swayVels[i] = nextVel;
        }

        const dist = Math.abs(centerFloat - i);
        const depthScale = 1 - Math.min(1.6, dist) * 0.065;
        const depthBright = 1 - Math.min(1.6, dist) * 0.11;
        const zIndex = 30 - Math.round(dist * 5);

        const depthEl = depthRefs.current[i];
        if (depthEl) {
          depthEl.style.transform = `translate3d(-50%, 0, 0) scale(${depthScale.toFixed(4)})`;
          const nextZ = String(zIndex);
          if (depthEl.style.zIndex !== nextZ) depthEl.style.zIndex = nextZ;
          depthEl.style.opacity = depthBright.toFixed(3);
        }
        const swayEl = swayRefs.current[i];
        if (swayEl) {
          swayEl.style.transform = `rotate(${(p.swayAngles[i] ?? 0).toFixed(2)}deg)`;
        }
      }

      // Direct GPU transform on track & ghost wordmark parallax for silky 60-120fps
      if (trackRef.current) {
        trackRef.current.style.transform = `translate3d(${p.x.toFixed(2)}px, 0, 0)`;
      }
      if (wordmarkRef.current) {
        const parallaxFactor = window.innerWidth < 640 ? 0.12 : 0.24;
        wordmarkRef.current.style.transform = `translate3d(${(p.x * parallaxFactor).toFixed(2)}px, 0, 0)`;
      }

      rafId = inView && !document.hidden ? requestAnimationFrame(tick) : 0;
    };

    const syncVisibility = (visible: boolean) => {
      inView = visible;
      if ((!visible || document.hidden) && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (visible && !rafId && !document.hidden) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };
    const observer = new IntersectionObserver(([entry]) => syncVisibility(entry.isIntersecting));
    if (stageRef.current) observer.observe(stageRef.current);
    const onVisibility = () => syncVisibility(inView);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [isPaused, minX, maxX, products, spacing, reducedMotion, onActiveIndexChange]);

  // Pointer drag + rubber-band edge resistance (uses window listeners so child clicks never get swallowed)
  const endDrag = useCallback(() => {
    const p = physRef.current;
    if (!p.isDragging) return;
    p.isDragging = false;
    // Clamp release velocity
    p.vx = Math.max(-2400, Math.min(2400, p.vx));
    if (Math.abs(p.vx) < 110) {
      p.vx = 0;
      snapToNearest();
    }
  }, [snapToNearest]);

  useEffect(() => {
    const onWindowMove = (e: PointerEvent) => {
      const p = physRef.current;
      if (!p.isDragging) return;

      const dx = e.clientX - p.dragStartX;
      p.dragMovedDist = Math.max(p.dragMovedDist, Math.abs(dx));

      let nextX = p.dragStartRackX + dx;
      // Rubber-band overscroll resistance at rack boundaries
      if (nextX > maxX) {
        nextX = maxX + (nextX - maxX) * 0.26;
      } else if (nextX < minX) {
        nextX = minX + (nextX - minX) * 0.26;
      }

      const now = performance.now();
      const dt = Math.max(8, now - p.lastPointerTime);
      const instantVx = ((e.clientX - p.lastPointerX) / dt) * 1000;
      p.vx = p.vx * 0.45 + instantVx * 0.55;
      p.lastPointerX = e.clientX;
      p.lastPointerTime = now;
      p.x = nextX;
    };

    const onWindowUp = () => {
      endDrag();
    };

    window.addEventListener('pointermove', onWindowMove, { passive: true });
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
    return () => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);
    };
  }, [minX, maxX, endDrag]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPaused) return;
    // Do not start rack drag if clicking interactive buttons/links inside quick-add
    const target = e.target as HTMLElement;
    if (target.closest('button') && !target.closest('[data-garment-trigger="true"]')) return;

    const p = physRef.current;
    p.isDragging = true;
    p.dragStartX = e.clientX;
    p.dragStartRackX = p.x;
    p.lastPointerX = e.clientX;
    p.lastPointerTime = performance.now();
    p.dragMovedDist = 0;
    p.vx = 0;
  };

  // Mouse wheel / trackpad navigation at top of page
  useEffect(() => {
    const el = stageRef.current;
    if (!el || isPaused) return;

    const handleWheel = (e: WheelEvent) => {
      const hasHorizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      const atTopOfPage = window.scrollY <= 18;

      if (!hasHorizontal && !atTopOfPage) {
        return; // Let Lenis handle normal vertical page scrolling below the rack
      }

      const delta = hasHorizontal ? e.deltaX : e.deltaY;
      const p = physRef.current;

      // If scrolling down vertically while already at the very end of the rack, let page scroll smoothly to Story!
      if (!hasHorizontal && delta > 0 && p.x <= minX + 4 && p.snappedIndex === products.length - 1) {
        return;
      }

      // If scrolling up vertically at top of page and already at item 0, allow default
      if (!hasHorizontal && delta < 0 && p.x >= maxX - 4 && p.snappedIndex === 0) {
        return;
      }

      e.preventDefault();
      const next = p.targetX - delta * 1.15;
      p.targetX = Math.max(minX - 60, Math.min(maxX + 60, next));
      p.x += (p.targetX - p.x) * 0.35;

      const clampedTarget = Math.max(minX, Math.min(maxX, next));
      p.targetX = clampedTarget;
      const nearest = Math.max(0, Math.min(products.length - 1, Math.round(-clampedTarget / spacing)));
      if (nearest !== p.snappedIndex) {
        p.snappedIndex = nearest;
        onActiveIndexChange(nearest);
      }

      window.clearTimeout(p.wheelSnapTimer);
      p.wheelSnapTimer = window.setTimeout(() => {
        snapToNearest();
      }, 140);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleWheel);
    };
  }, [isPaused, minX, maxX, products.length, spacing, onActiveIndexChange, snapToNearest]);

  // Keyboard arrow navigation when rack is active
  useEffect(() => {
    if (isPaused) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToIndex(physRef.current.snappedIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToIndex(physRef.current.snappedIndex - 1);
      } else if (e.key === 'Enter' && document.activeElement === document.body) {
        const current = products[physRef.current.snappedIndex];
        if (current) onSelectProduct(current, physRef.current.snappedIndex);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPaused, goToIndex, products, onSelectProduct]);

  const railVisible = introPhase !== 'logo';
  const hangersVisible = introPhase === 'hangers' || introPhase === 'wordmark' || introPhase === 'done';
  const wordmarkVisible = introPhase === 'wordmark' || introPhase === 'done';
  const controlsVisible = introPhase === 'done';

  const currentProduct = products[activeIndex] ?? products[0];

  const handleQuickAddClick = (e: React.MouseEvent, product: Product, size: GarmentSize) => {
    e.stopPropagation();
    onQuickAdd(product, size);
    const key = `${product.id}-${size}`;
    setQuickAddedKey(key);
    window.setTimeout(() => {
      setQuickAddedKey((prev) => (prev === key ? null : prev));
    }, 1100);
  };

  return (
    <section
      ref={stageRef}
      id="new-arrivals"
      data-cursor-surface="light"
      aria-label="New Arrivals Interactive Showroom Clothing Rack"
      onScroll={(e) => {
        // Prevent browser keyboard focus from shifting rack container horizontally
        if (e.currentTarget.scrollLeft !== 0) e.currentTarget.scrollLeft = 0;
      }}
      onPointerDown={handlePointerDown}
      onMouseEnter={() => onCursorMode('drag')}
      onMouseLeave={() => onCursorMode('default')}
      className="relative w-full h-[100svh] min-h-[640px] max-h-[1080px] overflow-hidden select-none touch-pan-y"
    >
      {/* Subtle architectural floor-less studio vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 84% 72% at 50% 44%, rgba(255,255,255,0.48) 0%, rgba(214,210,201,0.34) 64%, rgba(178,173,163,0.48) 100%)',
        }}
      />

      {/* Fine 1px architectural frame & grid rules */}
      <div className="pointer-events-none absolute inset-3 sm:inset-5 border border-[#141414]/12 z-10">
        <div className="absolute inset-y-0 left-[17%] w-px bg-[#141414]/[0.055]" />
        <div className="absolute inset-y-0 left-1/2 w-px bg-[#141414]/[0.04]" />
        <div className="absolute inset-y-0 right-[17%] w-px bg-[#141414]/[0.055]" />
        <div className="absolute inset-x-0 bottom-[11%] h-px bg-[#141414]/[0.06]" />
      </div>

      {/* Massive stacked ghost THREAD THEORY wordmark behind the garments (moves with slower parallax) */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{
          opacity: wordmarkVisible ? 0.14 : 0,
          scale: wordmarkVisible ? 1 : 1.05,
        }}
        transition={{ duration: 1.0, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden z-[4]"
      >
        <div
          ref={wordmarkRef}
          className="flex flex-col items-center justify-center leading-[0.86] tracking-[-0.04em] text-[#141414] will-change-transform select-none"
        >
          <span className="font-expanded font-bold uppercase text-[15.5vw] sm:text-[18vw] lg:text-[15.5vw] whitespace-nowrap">
            THREAD
          </span>
          <span className="font-expanded font-bold uppercase text-[15.5vw] sm:text-[18vw] lg:text-[15.5vw] whitespace-nowrap">
            THEORY
          </span>
        </div>
      </motion.div>

      {/* Ceiling vertical brushed chrome suspension rods */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: railVisible ? 1 : 0 }}
        transition={{ duration: 0.7 }}
        className="pointer-events-none absolute top-0 left-[17%] w-[3px] h-[18%] chrome-rod z-20"
      />
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{ opacity: railVisible ? 1 : 0 }}
        transition={{ duration: 0.7 }}
        className="pointer-events-none absolute top-0 right-[17%] w-[3px] h-[18%] chrome-rod z-20"
      />

      {/* Horizontal Brushed Chrome Rail drawing left -> right */}
      <motion.div
        aria-hidden="true"
        initial={false}
        animate={{
          scaleX: railVisible ? 1 : 0,
          opacity: railVisible ? 1 : 0,
        }}
        transition={{
          duration: reducedMotion ? 0.05 : 1.2,
          ease: [0.645, 0.045, 0.355, 1],
        }}
        style={{ transformOrigin: 'left center' }}
        className="pointer-events-none absolute top-[18%] left-0 right-0 h-[7px] chrome-rail z-20 will-change-transform"
      >
        {/* Chrome rod mounting collars */}
        <div className="absolute left-[17%] -top-[4px] -translate-x-1/2 w-[11px] h-[15px] rounded-sm chrome-rod border border-black/15" />
        <div className="absolute right-[17%] -top-[4px] translate-x-1/2 w-[11px] h-[15px] rounded-sm chrome-rod border border-black/15" />
      </motion.div>

      {/* Hanging Garment Rail Track */}
      <div
        className="absolute top-[18%] left-1/2 z-20 h-[66%] pointer-events-none"
        style={{ width: 0 }}
      >
        <div ref={trackRef} className="relative h-full will-change-transform">
          {products.map((product, index) => {
            const xOffset = index * spacing;
            const initialDist = Math.abs(activeIndex - index);
            const initialScale = 1 - Math.min(1.6, initialDist) * 0.065;
            const initialZ = 30 - Math.round(initialDist * 5);

            const isHovered = hoveredId === product.id;
            const isMobileFlipped = mobileFlippedId === product.id;
            const activeSide: 'front' | 'back' = isHovered || isMobileFlipped ? 'back' : 'front';

            const staggerDelay = reducedMotion ? 0 : index * 0.18;

            return (
              <div
                key={product.id}
                ref={(node) => {
                  depthRefs.current[index] = node;
                }}
                style={{
                  position: 'absolute',
                  left: `${xOffset}px`,
                  top: '-6px',
                  zIndex: initialZ,
                  transform: `translate3d(-50%, 0, 0) scale(${initialScale.toFixed(4)})`,
                  transformOrigin: '50% 8px',
                }}
                className="w-[270px] sm:w-[320px] lg:w-[355px] pointer-events-auto will-change-transform"
              >
                {/* Drop-in spring entrance from ceiling */}
                <motion.div
                  initial={false}
                  animate={
                    hangersVisible
                      ? { y: 0, opacity: 1 }
                      : { y: -240, opacity: 0 }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0.05 }
                      : {
                          type: 'spring',
                          stiffness: 140,
                          damping: 16,
                          delay: staggerDelay,
                        }
                  }
                  style={{ transformOrigin: '50% 8px' }}
                >
                  {/* Velocity-coupled pendulum sway wrapper around hanger hook */}
                  <div
                    ref={(node) => {
                      swayRefs.current[index] = node;
                    }}
                    style={{
                      transform: 'rotate(0deg)',
                      transformOrigin: '50% 8px',
                    }}
                    className="group relative flex flex-col items-center will-change-transform"
                    onMouseEnter={() => {
                      setHoveredId(product.id);
                      onCursorMode('view');
                    }}
                    onMouseLeave={() => {
                      setHoveredId((prev) => (prev === product.id ? null : prev));
                      onCursorMode('drag');
                    }}
                  >
                    {/* Garment interactive trigger */}
                    <button
                      type="button"
                      data-garment-trigger="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (physRef.current.dragMovedDist > 10) return;
                        onSelectProduct(product, index);
                      }}
                      aria-label={`Inspect ${product.name}, $${product.price}`}
                      className="relative w-full aspect-[500/560] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#141414]/40 rounded-lg"
                    >
                      <FlippableGarment
                        product={product}
                        side={activeSide}
                        reducedMotion={reducedMotion}
                        className="w-full h-full"
                      />

                      {/* NEW ARRIVAL woven hangtag when viewing New Arrivals or on new items */}
                      {(showNewBadge || product.isNewArrival) && showNewBadge && (
                        <span className="absolute top-[18%] right-[14%] px-2 py-0.5 rounded-full bg-[#141414] text-[#EFEDE8] font-mono-tech text-[9px] uppercase tracking-[0.2em] shadow-md">
                          NEW
                        </span>
                      )}
                    </button>

                    {/* Subtle Hover Quick-Add Strip below hem (never crowds the shirt) */}
                    <div
                      className={`mt-1 hidden sm:flex flex-col items-center gap-1.5 transition-all duration-300 ${
                        isHovered || index === activeIndex
                          ? 'opacity-100 translate-y-0'
                          : 'opacity-0 translate-y-2 pointer-events-none'
                      }`}
                    >
                      <div className="flex items-center gap-2 font-mono-tech text-[10px] tracking-[0.12em] uppercase text-[#141414]/75">
                        <span className="font-sans font-medium text-[11px] tracking-tight text-[#141414] normal-case">
                          {product.name}
                        </span>
                        <span className="opacity-35">·</span>
                        <span>${product.price}</span>
                      </div>

                      {/* Quick-add size strip appears specifically on hover */}
                      <div
                        className={`flex items-center gap-1 px-2 py-1 rounded-full bg-white/75 backdrop-blur-md border border-[#141414]/12 shadow-sm transition-all duration-250 ${
                          isHovered ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
                        }`}
                      >
                        <span className="font-mono-tech text-[8.5px] uppercase tracking-[0.16em] text-[#141414]/55 pl-1 pr-0.5">
                          Quick Add
                        </span>
                        {product.sizes.map((size) => {
                          const key = `${product.id}-${size}`;
                          const justAdded = quickAddedKey === key;
                          return (
                            <button
                              key={size}
                              type="button"
                              onClick={(e) => handleQuickAddClick(e, product, size)}
                              onMouseEnter={() => onCursorMode('pointer')}
                              onMouseLeave={() => onCursorMode('view')}
                              className={`px-1.5 py-0.5 rounded-full font-mono-tech text-[9px] transition-colors ${
                                justAdded
                                  ? 'bg-[#141414] text-[#EFEDE8]'
                                  : 'text-[#141414]/80 hover:bg-[#141414] hover:text-[#EFEDE8]'
                              }`}
                            >
                              {justAdded ? '✓' : size}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Showroom HUD: Index Counter + Prev/Next + Hint + Mobile C-Center & Flip */}
      <motion.div
        initial={false}
        animate={{ opacity: controlsVisible ? 1 : 0, y: controlsVisible ? 0 : 10 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-x-0 bottom-5 sm:bottom-8 px-6 sm:px-10 z-30"
      >
        <div className="max-w-[1620px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Bottom-left: Slide Counter & Mobile Quick Info */}
          <div className="pointer-events-auto flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
            <div className="flex items-center gap-3">
              <span className="font-mono-tech text-[11px] tracking-[0.2em] text-[#141414]/80">
                {String(activeIndex + 1).padStart(2, '0')} / {String(products.length).padStart(2, '0')}
              </span>
              <div className="w-16 sm:w-24 h-px bg-[#141414]/15 overflow-hidden relative">
                <div
                  className="h-full bg-[#141414] transition-all duration-300"
                  style={{
                    width: `${((activeIndex + 1) / Math.max(1, products.length)) * 100}%`,
                  }}
                />
              </div>
            </div>

            {/* Mobile Product Quick Label + Flip + Center "C" button */}
            {currentProduct && (
              <div className="flex sm:hidden items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setMobileFlippedId((prev) =>
                      prev === currentProduct.id ? null : currentProduct.id
                    )
                  }
                  aria-label="Flip active shirt front or back"
                  className="w-8 h-8 rounded-full border border-[#141414]/20 bg-white/75 backdrop-blur-md flex items-center justify-center text-[#141414]"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => snapToNearest()}
                  aria-label="Center nearest shirt"
                  title="Center nearest shirt"
                  className="w-8 h-8 rounded-full border border-[#141414]/25 bg-[#141414] text-[#EFEDE8] font-mono-tech text-[11px] font-semibold flex items-center justify-center"
                >
                  C
                </button>
              </div>
            )}
          </div>

          {/* Center-bottom Hint & Mobile Title */}
          <div className="flex flex-col items-center gap-1 text-center">
            {currentProduct && (
              <button
                type="button"
                onClick={() => onSelectProduct(currentProduct, activeIndex)}
                className="sm:hidden pointer-events-auto font-display text-sm font-semibold tracking-tight text-[#141414]"
              >
                {currentProduct.name} — ${currentProduct.price}
              </button>
            )}
            <p className="font-mono-tech text-[9.5px] sm:text-[10.5px] uppercase tracking-[0.24em] text-[#141414]/65">
              DRAG TO EXPLORE · HOVER TO TURN · CLICK TO DISCOVER
            </p>
          </div>

          {/* Bottom-right: Rack Filter Switch + Prev / Next Controls + Scroll to Collection */}
          <div className="pointer-events-auto flex items-center gap-2">
            <div className="hidden md:inline-flex items-center p-0.5 rounded-full border border-[#141414]/15 bg-white/55 backdrop-blur-md mr-1">
              <button
                type="button"
                onClick={() => onToggleRackFilter('new')}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('drag')}
                className={`px-2.5 py-1 rounded-full font-mono-tech text-[9px] uppercase tracking-[0.14em] transition-colors ${
                  rackFilter === 'new'
                    ? 'bg-[#141414] text-[#EFEDE8]'
                    : 'text-[#141414]/70 hover:text-[#141414]'
                }`}
              >
                New (04)
              </button>
              <button
                type="button"
                onClick={() => onToggleRackFilter('all')}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('drag')}
                className={`px-2.5 py-1 rounded-full font-mono-tech text-[9px] uppercase tracking-[0.14em] transition-colors ${
                  rackFilter === 'all'
                    ? 'bg-[#141414] text-[#EFEDE8]'
                    : 'text-[#141414]/70 hover:text-[#141414]'
                }`}
              >
                All (06)
              </button>
            </div>
            <button
              type="button"
              onClick={() => goToIndex(activeIndex - 1)}
              disabled={activeIndex <= 0}
              onMouseEnter={() => onCursorMode('pointer')}
              onMouseLeave={() => onCursorMode('drag')}
              aria-label="Previous garment"
              className="w-9 h-9 rounded-full border border-[#141414]/18 bg-white/65 backdrop-blur-md flex items-center justify-center text-[#141414] disabled:opacity-30 hover:bg-[#141414] hover:text-[#EFEDE8] transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => goToIndex(activeIndex + 1)}
              disabled={activeIndex >= products.length - 1}
              onMouseEnter={() => onCursorMode('pointer')}
              onMouseLeave={() => onCursorMode('drag')}
              aria-label="Next garment"
              className="w-9 h-9 rounded-full border border-[#141414]/18 bg-white/65 backdrop-blur-md flex items-center justify-center text-[#141414] disabled:opacity-30 hover:bg-[#141414] hover:text-[#EFEDE8] transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onScrollToCollection}
              onMouseEnter={() => onCursorMode('pointer')}
              onMouseLeave={() => onCursorMode('drag')}
              className="hidden lg:inline-flex items-center gap-1.5 ml-1 px-3 py-2 rounded-full border border-[#141414]/15 bg-white/55 backdrop-blur-md font-mono-tech text-[9.5px] uppercase tracking-[0.18em] text-[#141414]/75 hover:bg-[#141414] hover:text-[#EFEDE8] transition-colors"
            >
              Collections ↓
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
};
