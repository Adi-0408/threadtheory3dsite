import React, { useEffect, useRef, useState } from 'react';

export type CursorMode = 'default' | 'drag' | 'view' | 'grab' | 'pull' | 'release' | 'pointer';

interface CursorProps {
  mode: CursorMode;
  isDarkTheme?: boolean;
  reducedMotion: boolean;
}

/**
 * Dual-layer architectural cursor for desktop fine-pointer devices:
 * - Fast precision center reticle dot (instant click accuracy)
 * - Smoothly trailing outer frame ring that adapts to light/dark surfaces
 *   via both `isDarkTheme` prop and live `[data-cursor-surface]` hit-testing
 * - Dual-contrast hairline halos guarantee visibility across every fabric & backdrop
 */
export const Cursor: React.FC<CursorProps> = ({
  mode,
  isDarkTheme = false,
  reducedMotion,
}) => {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const [detectedDark, setDetectedDark] = useState<boolean | null>(null);

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({
    tx: -100,
    ty: -100,
    dotX: -100,
    dotY: -100,
    ringX: -100,
    ringY: -100,
  });

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    if (!finePointer || reducedMotion) {
      setEnabled(false);
      document.body.classList.remove('custom-cursor-active');
      return;
    }

    setEnabled(true);
    document.body.classList.add('custom-cursor-active');

    const handleMove = (e: PointerEvent) => {
      const p = posRef.current;
      if (p.tx < 0) {
        p.dotX = e.clientX;
        p.dotY = e.clientY;
        p.ringX = e.clientX;
        p.ringY = e.clientY;
      }
      p.tx = e.clientX;
      p.ty = e.clientY;
      setVisible(true);
      if (!rafId && !document.hidden) rafId = requestAnimationFrame(tick);

      const target = e.target as HTMLElement | null;
      const surfaceNode = target?.closest?.('[data-cursor-surface]');
      if (surfaceNode) {
        setDetectedDark(surfaceNode.getAttribute('data-cursor-surface') === 'dark');
      } else {
        setDetectedDark(null);
      }
    };

    const handleDown = () => setIsPressed(true);
    const handleUp = () => setIsPressed(false);
    const handleLeave = () => setVisible(false);
    const handleEnter = () => setVisible(true);

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    document.addEventListener('mouseenter', handleEnter);

    let rafId = 0;
    const tick = () => {
      const p = posRef.current;
      // Fast precision dot + silky trailing outer ring
      p.dotX += (p.tx - p.dotX) * 0.72;
      p.dotY += (p.ty - p.dotY) * 0.72;
      p.ringX += (p.tx - p.ringX) * 0.2;
      p.ringY += (p.ty - p.ringY) * 0.2;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${p.dotX.toFixed(2)}px, ${p.dotY.toFixed(2)}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${p.ringX.toFixed(2)}px, ${p.ringY.toFixed(2)}px, 0)`;
      }
      const moving =
        Math.abs(p.tx - p.dotX) + Math.abs(p.ty - p.dotY) +
        Math.abs(p.tx - p.ringX) + Math.abs(p.ty - p.ringY) > 0.04;
      rafId = moving && !document.hidden ? requestAnimationFrame(tick) : 0;
    };

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.body.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      document.removeEventListener('mouseleave', handleLeave);
      document.removeEventListener('mouseenter', handleEnter);
    };
  }, [reducedMotion]);

  if (!enabled || !visible) return null;

  const isDarkSurface = detectedDark !== null ? detectedDark : isDarkTheme;
  const isView = mode === 'view';
  const isDrag = mode === 'drag';
  const isGrab = mode === 'grab';
  const isPull = mode === 'pull';
  const isRelease = mode === 'release';
  const isPointer = mode === 'pointer';

  const ringSize = isRelease ? 62 : isView || isPull || isGrab ? 54 : isDrag ? 46 : isPointer ? 28 : 18;
  const showDot = !isView && !isDrag && !isGrab && !isPull && !isRelease;

  // Dual-contrast styling ensures crisp visibility on both light & dark surfaces
  const ringThemeClass =
    isView || isRelease
      ? isDarkSurface
        ? 'bg-[#F4F1EA]/95 border-white/85 text-[#141414] shadow-[0_6px_26px_rgba(0,0,0,0.48)]'
        : 'bg-[#141414]/92 border-black/20 text-[#EFEDE8] shadow-[0_6px_24px_rgba(0,0,0,0.22)]'
      : isPull || isGrab
      ? isDarkSurface
        ? 'bg-[#1A1A1E]/86 border-[#F4F1EA]/75 text-[#F4F1EA] shadow-[0_6px_22px_rgba(0,0,0,0.45)]'
        : 'bg-white/90 border-[#141414]/60 text-[#141414] shadow-[0_6px_20px_rgba(0,0,0,0.14)]'
      : isDrag
      ? isDarkSurface
        ? 'bg-[#1A1A1D]/82 border-[#F4F1EA]/65 text-[#F4F1EA] shadow-[0_4px_18px_rgba(0,0,0,0.4)]'
        : 'bg-white/84 border-[#141414]/45 text-[#141414] shadow-[0_4px_16px_rgba(0,0,0,0.1)]'
      : isPointer
      ? isDarkSurface
        ? 'bg-[#F4F1EA]/14 border-[#F4F1EA]/90 text-[#F4F1EA] shadow-[0_0_0_1px_rgba(0,0,0,0.45)]'
        : 'bg-[#141414]/10 border-[#141414]/85 text-[#141414] shadow-[0_0_0_1px_rgba(255,255,255,0.6)]'
      : isDarkSurface
      ? 'bg-white/[0.04] border-[#F4F1EA]/85 shadow-[0_0_0_1px_rgba(0,0,0,0.45)]'
      : 'bg-black/[0.02] border-[#141414]/75 shadow-[0_0_0_1px_rgba(255,255,255,0.6)]';

  const dotThemeStyle: React.CSSProperties = isDarkSurface
    ? {
        backgroundColor: '#F4F1EA',
        boxShadow: '0 0 0 1.5px rgba(14, 14, 16, 0.55)',
      }
    : {
        backgroundColor: '#141414',
        boxShadow: '0 0 0 1.5px rgba(239, 237, 232, 0.75)',
      };

  return (
    <>
      {/* Trailing architectural outer ring */}
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[120] will-change-transform"
      >
        <div
          style={{
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            transform: `translate(-50%, -50%) scale(${isPressed ? 0.85 : 1})`,
            transition:
              'width 0.28s cubic-bezier(0.22, 1, 0.36, 1), height 0.28s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, border-color 0.2s ease, transform 0.14s ease',
          }}
          className={`relative flex items-center justify-center rounded-full border-[1.25px] backdrop-blur-xs ${ringThemeClass}`}
        >
          {/* Subtle architectural crosshair ticks on pointer hover */}
          {isPointer && (
            <>
              <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-px h-1 bg-current opacity-75" />
              <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-px h-1 bg-current opacity-75" />
              <span className="absolute -left-0.5 top-1/2 -translate-y-1/2 h-px w-1 bg-current opacity-75" />
              <span className="absolute -right-0.5 top-1/2 -translate-y-1/2 h-px w-1 bg-current opacity-75" />
            </>
          )}

          {isView && (
            <span className="font-mono-tech text-[8px] font-semibold tracking-[0.18em] uppercase">
              VIEW
            </span>
          )}
          {isGrab && (
            <span className="font-mono-tech text-[8px] font-semibold tracking-[0.18em] uppercase">
              GRAB
            </span>
          )}
          {isPull && (
            <span className="font-mono-tech text-[8px] font-semibold tracking-[0.16em] uppercase flex flex-col items-center leading-tight">
              <span>PULL</span>
              <span className="text-[7px] opacity-70">↓</span>
            </span>
          )}
          {isRelease && (
            <span className="font-mono-tech text-[7.5px] font-semibold tracking-[0.14em] uppercase">
              OPEN ↗
            </span>
          )}
          {isDrag && (
            <span className="font-mono-tech text-[7.5px] font-semibold tracking-[0.12em] uppercase flex items-center gap-0.5">
              <span>‹</span>
              <span>DRAG</span>
              <span>›</span>
            </span>
          )}
        </div>
      </div>

      {/* Fast precision center reticle dot */}
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[121] will-change-transform"
      >
        <div
          style={{
            ...dotThemeStyle,
            width: isPointer ? '4px' : '3.5px',
            height: isPointer ? '4px' : '3.5px',
            opacity: showDot ? 1 : 0,
            transform: `translate(-50%, -50%) scale(${isPressed ? 1.45 : 1})`,
            transition: 'opacity 0.16s ease, transform 0.14s ease, background-color 0.18s ease',
          }}
          className="rounded-full"
        />
      </div>
    </>
  );
};
