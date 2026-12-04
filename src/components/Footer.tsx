import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import { CursorMode } from './Cursor';
import { NavSection, RollingText } from './Nav';
import { ThankYouWave } from './ThankYouWave';

interface FooterProps {
  onSelectSection: (section: NavSection) => void;
  onReplayIntro: () => void;
  onCursorMode: (mode: CursorMode) => void;
  reducedMotion?: boolean;
}

const NEWSLETTER_KEY = 'thread-theory-newsletter-v1';

export const Footer: React.FC<FooterProps> = ({
  onSelectSection,
  onReplayIntro,
  onCursorMode,
  reducedMotion = false,
}) => {
  const [email, setEmail] = useState('');
  const [savedEmail, setSavedEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const existing = localStorage.getItem(NEWSLETTER_KEY);
      if (existing) setSavedEmail(existing);
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    try {
      localStorage.setItem(NEWSLETTER_KEY, cleaned);
    } catch {
      // Ignore storage failures
    }
    setSavedEmail(cleaned);
    setEmail('');
  };

  return (
    <footer
      data-cursor-surface="dark"
      className="relative w-full bg-[#121213] text-[#EFEDE8] border-t border-white/12 pt-16 sm:pt-24 pb-10 px-5 sm:px-10 overflow-hidden"
    >
      <div className="max-w-[1640px] mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-16 border-b border-white/12">
          {/* Brand Summary */}
          <div className="md:col-span-4">
            <span className="font-expanded text-xs uppercase tracking-[0.2em] font-semibold">
              THREAD THEORY®
            </span>
            <p className="mt-3 text-xs leading-relaxed text-[#EFEDE8]/65 max-w-xs">
              Luxury streetwear &amp; contemporary architectural tailoring. Interactive showroom
              edition — Wear Your Difference.
            </p>
            <button
              type="button"
              onClick={onReplayIntro}
              onMouseEnter={() => onCursorMode('pointer')}
              onMouseLeave={() => onCursorMode('default')}
              className="mt-5 editorial-link font-mono-tech text-[10px] uppercase tracking-[0.2em] text-[#EFEDE8]/75 hover:text-white"
            >
              Replay Opening Sequence ↺
            </button>
          </div>

          {/* Showroom Navigation */}
          <div className="md:col-span-3">
            <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#EFEDE8]/45 mb-4">
              Showroom
            </h3>
            <ul className="space-y-2.5 text-sm">
              {(
                [
                  ['new-arrivals', 'New Arrivals Rack'],
                  ['collection', 'The Collection'],
                  ['story', 'Our Story'],
                  ['lookbook', 'Lookbook'],
                ] as Array<[NavSection, string]>
              ).map(([sec, label]) => (
                <li key={sec}>
                  <button
                    type="button"
                    onClick={() => onSelectSection(sec)}
                    onMouseEnter={() => onCursorMode('pointer')}
                    onMouseLeave={() => onCursorMode('default')}
                    className="group editorial-link text-[#EFEDE8]/80 hover:text-white"
                  >
                    <RollingText text={label} />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Local-Only Newsletter Sign-up */}
          <div className="md:col-span-5">
            <h3 className="font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#EFEDE8]/45 mb-3">
              Private Dispatch (Local Browser Demo)
            </h3>
            <p className="text-xs text-[#EFEDE8]/65 mb-4">
              Receive drop previews and private showroom invitations. Stored locally in your browser
              only — nothing is transmitted externally.
            </p>

            {savedEmail ? (
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    Saved locally for <strong className="font-mono-tech">{savedEmail}</strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.removeItem(NEWSLETTER_KEY);
                    } catch {
                      // Ignore
                    }
                    setSavedEmail(null);
                  }}
                  className="font-mono-tech text-[9.5px] uppercase tracking-[0.16em] opacity-65 hover:opacity-100"
                >
                  Clear
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} noValidate className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="atelier@domain.com"
                  aria-label="Newsletter email address"
                  className="flex-1 px-4 py-2.5 rounded-full bg-white/[0.06] border border-white/15 text-xs text-[#EFEDE8] placeholder:text-white/35 focus:outline-none focus:border-white/50"
                />
                <button
                  type="submit"
                  onMouseEnter={() => onCursorMode('pointer')}
                  onMouseLeave={() => onCursorMode('default')}
                  className="px-6 py-2.5 rounded-full bg-[#EFEDE8] text-[#141414] font-mono-tech text-[10.5px] font-semibold uppercase tracking-[0.18em] hover:bg-white transition-colors"
                >
                  Join List
                </button>
              </form>
            )}
            {error && <p className="mt-2 text-xs text-red-400">{error}</p>}
          </div>
        </div>

        {/* Oversized Seamless Rotating Wordmark Strip */}
        <div
          aria-label="THREAD THEORY rotating brand strip"
          className="marquee-strip-wrap -mx-5 sm:-mx-10 pt-8 pb-6 select-none overflow-hidden"
        >
          <div className="marquee-strip-track items-center">
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1}
                className="flex items-center shrink-0"
              >
                {[0, 1, 2].map((rep) => (
                  <div key={rep} className="flex items-center shrink-0">
                    <span className="font-expanded font-bold uppercase text-[11vw] sm:text-[9.5vw] lg:text-[8.5vw] leading-[0.9] tracking-[-0.03em] text-[#EFEDE8]/16 whitespace-nowrap px-6 sm:px-10">
                      THREAD THEORY<sup className="text-[0.42em] ml-1 align-super">®</sup>
                    </span>
                    <span className="font-mono-tech text-xs sm:text-sm uppercase tracking-[0.34em] text-[#EFEDE8]/28 whitespace-nowrap px-4 sm:px-6">
                      · WEAR YOUR DIFFERENCE ·
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Monumental Liquid-Wave THANK YOU Showcase */}
        <div className="border-t border-white/10">
          <ThankYouWave reducedMotion={reducedMotion} />
        </div>
      </div>
    </footer>
  );
};
