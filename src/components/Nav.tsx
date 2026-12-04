import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export type NavSection = 'collection' | 'new-arrivals' | 'story' | 'lookbook';

interface NavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  bagCount: number;
  onOpenBag: () => void;
  isDarkTheme: boolean;
  isScrolled?: boolean;
  visible: boolean;
  onCursorMode: (mode: 'default' | 'pointer') => void;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string }> = [
  { id: 'new-arrivals', label: 'New Arrivals' },
  { id: 'collection', label: 'Collection' },
  { id: 'story', label: 'Our Story' },
  { id: 'lookbook', label: 'Lookbook' },
];

export const RollingText: React.FC<{ text: string; className?: string }> = ({
  text,
  className = '',
}) => (
  <span className={`rolling-text-wrap ${className}`}>
    <span className="rolling-text-inner">{text}</span>
    <span aria-hidden="true" className="rolling-text-clone">
      {text}
    </span>
  </span>
);

export const Nav: React.FC<NavProps> = ({
  activeSection,
  onSelectSection,
  bagCount,
  onOpenBag,
  isDarkTheme,
  isScrolled = false,
  visible,
  onCursorMode,
}) => {
  const [badgeBounce, setBadgeBounce] = useState(false);

  useEffect(() => {
    if (bagCount === 0) return;
    setBadgeBounce(true);
    const t = window.setTimeout(() => setBadgeBounce(false), 420);
    return () => window.clearTimeout(t);
  }, [bagCount]);

  const pillClasses = isDarkTheme
    ? 'bg-[#141414]/72 border-white/16 text-[#F4F1EA]'
    : 'bg-white/62 border-[#141414]/12 text-[#141414]';

  const brandClasses = isDarkTheme
    ? 'bg-[#141414]/72 border-white/16 text-[#F4F1EA] backdrop-blur-md'
    : isScrolled
    ? 'bg-white/68 border-[#141414]/12 text-[#141414] backdrop-blur-md shadow-xs'
    : 'bg-transparent border-transparent text-[#141414]';

  return (
    <motion.header
      initial={false}
      animate={{
        opacity: visible ? 1 : 0,
        y: visible ? 0 : -10,
      }}
      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-0 left-0 right-0 z-50 pointer-events-none px-4 sm:px-8 pt-4 sm:pt-6"
    >
      <div className="max-w-[1680px] mx-auto flex items-center justify-between gap-2">
        {/* Top-left brand wordmark */}
        <button
          type="button"
          onClick={() => onSelectSection('collection')}
          onMouseEnter={() => onCursorMode('pointer')}
          onMouseLeave={() => onCursorMode('default')}
          className={`pointer-events-auto group flex items-center px-3.5 py-1.5 rounded-full border transition-colors duration-500 ${brandClasses}`}
        >
          <span className="font-expanded text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap">
            THREAD THEORY<sup className="text-[8px] ml-0.5 font-normal">®</sup>
          </span>
        </button>

        {/* Centered floating glass pill nav (desktop & tablet) */}
        <nav
          aria-label="Primary Showroom Navigation"
          className={`pointer-events-auto hidden md:flex items-center gap-1 p-1 rounded-full border backdrop-blur-xl shadow-[0_6px_28px_rgba(0,0,0,0.06)] transition-colors duration-500 ${pillClasses}`}
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                onMouseEnter={() => onCursorMode('pointer')}
                onMouseLeave={() => onCursorMode('default')}
                className={`group relative px-4 py-1.5 rounded-full text-[11px] font-medium tracking-[0.06em] transition-colors duration-300 ${
                  isActive
                    ? isDarkTheme
                      ? 'text-[#141414]'
                      : 'text-[#EFEDE8]'
                    : isDarkTheme
                    ? 'text-[#F4F1EA]/78 hover:text-[#F4F1EA]'
                    : 'text-[#141414]/72 hover:text-[#141414]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className={`absolute inset-0 rounded-full ${
                      isDarkTheme ? 'bg-[#F4F1EA]' : 'bg-[#141414]'
                    }`}
                  />
                )}
                <span className="relative z-10">
                  <RollingText text={item.label} />
                </span>
              </button>
            );
          })}
        </nav>

        {/* Top-right BAG button with circular count badge */}
        <button
          type="button"
          onClick={onOpenBag}
          onMouseEnter={() => onCursorMode('pointer')}
          onMouseLeave={() => onCursorMode('default')}
          aria-label={`Open shopping bag, ${bagCount} items`}
          className={`pointer-events-auto group flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border backdrop-blur-xl transition-colors duration-500 ${pillClasses}`}
        >
          <span className="font-mono-tech text-[11px] font-medium tracking-[0.16em] uppercase">
            <RollingText text="BAG" />
          </span>
          <motion.span
            animate={badgeBounce ? { scale: [1, 1.38, 0.92, 1] } : { scale: 1 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className={`inline-flex items-center justify-center w-5 h-5 rounded-full font-mono-tech text-[10px] font-semibold transition-colors ${
              isDarkTheme
                ? 'bg-[#F4F1EA] text-[#141414]'
                : 'bg-[#141414] text-[#EFEDE8]'
            }`}
          >
            {bagCount}
          </motion.span>
        </button>
      </div>

      {/* Compact mobile floating pill bar */}
      <div className="md:hidden mt-2.5 flex justify-center">
        <nav
          aria-label="Mobile Showroom Navigation"
          className={`pointer-events-auto flex items-center gap-0.5 p-1 rounded-full border backdrop-blur-xl shadow-sm transition-colors duration-500 ${pillClasses}`}
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`relative px-2.5 py-1 rounded-full text-[10px] font-medium tracking-[0.03em] whitespace-nowrap transition-colors ${
                  isActive
                    ? isDarkTheme
                      ? 'text-[#141414]'
                      : 'text-[#EFEDE8]'
                    : isDarkTheme
                    ? 'text-[#F4F1EA]/75'
                    : 'text-[#141414]/70'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="nav-active-pill-mobile"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className={`absolute inset-0 rounded-full ${
                      isDarkTheme ? 'bg-[#F4F1EA]' : 'bg-[#141414]'
                    }`}
                  />
                )}
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </motion.header>
  );
};
