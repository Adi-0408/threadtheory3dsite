import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface PreloaderProps {
  onPhaseChange?: (phase: 'logo' | 'rail' | 'hangers' | 'wordmark' | 'done') => void;
  onComplete: () => void;
  reducedMotion: boolean;
}

const ease = [0.16, 1, 0.3, 1] as const;

/** A short editorial opening that lifts to reveal the animated showroom. */
export const Preloader: React.FC<PreloaderProps> = ({ onPhaseChange, onComplete, reducedMotion }) => {
  const [visible, setVisible] = useState(true);
  const finished = useRef(false);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    setVisible(false);
    onPhaseChange?.('done');
    onComplete();
  }, [onComplete, onPhaseChange]);

  useEffect(() => {
    if (reducedMotion) {
      const timer = window.setTimeout(finish, 1200);
      return () => window.clearTimeout(timer);
    }
    onPhaseChange?.('logo');
    const timers = [
      window.setTimeout(() => onPhaseChange?.('rail'), 850),
      window.setTimeout(() => setVisible(false), 1450),
      window.setTimeout(() => onPhaseChange?.('hangers'), 1780),
      window.setTimeout(() => onPhaseChange?.('wordmark'), 2620),
      window.setTimeout(finish, 3180),
    ];
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      timers.forEach(window.clearTimeout);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [finish, onPhaseChange, reducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="thread-theory-splash"
          initial={{ y: 0 }}
          exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { y: '-100%', transition: { duration: 0.95, ease } }}
          className="fixed inset-0 z-[90] overflow-hidden bg-[#EFEDE8] text-[#171715] select-none will-change-transform"
          aria-label="Thread Theory opening sequence"
        >
          <div aria-hidden="true" className="absolute inset-3 sm:inset-6 border border-[#171715]/15" />
          <div aria-hidden="true" className="absolute left-1/2 top-0 h-full w-px bg-[#171715]/[0.045]" />
          <div className="absolute left-8 top-8 sm:left-12 sm:top-11 font-mono-tech text-[9px] sm:text-[10px] uppercase tracking-[0.24em] text-[#716C64]">TT / 001</div>
          <div className="absolute right-8 top-8 sm:right-12 sm:top-11 font-mono-tech text-[9px] sm:text-[10px] uppercase tracking-[0.24em] text-[#716C64]">An exercise in individuality</div>

          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 28, rotate: -8 }}
              animate={{ opacity: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.8, ease }}
              className="relative mb-8 flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center border border-[#171715]/35 rounded-full"
            >
              <span className="font-expanded text-[26px] sm:text-[30px] font-semibold tracking-[-0.14em] pr-1">TT</span>
              <motion.span
                aria-hidden="true"
                initial={reducedMotion ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={{ delay: 0.4, duration: 0.8, ease }}
                style={{ transformOrigin: 'top' }}
                className="absolute -bottom-9 left-1/2 h-9 w-px bg-[#A52B37]"
              />
            </motion.div>
            <div className="overflow-hidden pt-1">
              <motion.h1
                initial={reducedMotion ? false : { y: '110%' }}
                animate={{ y: 0 }}
                transition={{ delay: 0.3, duration: 0.9, ease }}
                className="font-expanded text-[clamp(1.9rem,7.5vw,7rem)] font-semibold leading-[0.9] tracking-[-0.075em] uppercase whitespace-nowrap"
              >
                Thread Theory<span className="text-[#A52B37]">.</span>
              </motion.h1>
            </div>
            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.72, duration: 0.65, ease }}
              className="mt-5 font-mono-tech text-[10px] sm:text-xs uppercase tracking-[0.32em] text-[#716C64]"
            >
              Wear your difference
            </motion.p>
          </div>

          <div className="absolute inset-x-8 bottom-8 sm:inset-x-12 sm:bottom-11 flex items-end gap-6">
            <div className="min-w-0 flex-1">
              <div className="mb-3 flex justify-between font-mono-tech text-[9px] uppercase tracking-[0.2em] text-[#716C64]">
                <span>Opening the showroom</span><span>01 / 01</span>
              </div>
              <div className="h-px bg-[#171715]/20 overflow-hidden">
                <motion.div
                  initial={reducedMotion ? false : { scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 1.45, ease: [0.65, 0, 0.35, 1] }}
                  style={{ transformOrigin: 'left' }}
                  className="h-full w-full bg-[#A52B37]"
                />
              </div>
            </div>
            <button
              type="button"
              onClick={finish}
              className="shrink-0 border-b border-[#171715]/35 pb-1 font-mono-tech text-[10px] uppercase tracking-[0.18em] hover:border-[#A52B37] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#A52B37]"
            >
              Skip intro ↗
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
