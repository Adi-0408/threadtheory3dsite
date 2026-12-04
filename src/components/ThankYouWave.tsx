import React, { useEffect, useRef, useState } from 'react';

interface ThankYouWaveProps {
  reducedMotion?: boolean;
}

interface GlyphSpec {
  id: string;
  d: string;
  evenOdd?: boolean;
}

/**
 * Generates tall condensed architectural serif letter paths on a 300px cap height
 * (y = 20..320, slight optical overshoot y = 14..326) matching the Showroom editorial style.
 */
function buildThankYouGlyphs(): GlyphSpec[] {
  return [
    {
      id: 'T',
      d: (() => {
        const ox = 16;
        return [
          `M ${ox + 8} 20`,
          `L ${ox + 106} 20`,
          `Q ${ox + 114} 20 ${ox + 114} 28`,
          `L ${ox + 114} 58`,
          `C ${ox + 114} 65 ${ox + 109} 68 ${ox + 104} 68`,
          `C ${ox + 99} 68 ${ox + 96} 63 ${ox + 95} 55`,
          `C ${ox + 93} 42 ${ox + 87} 37 ${ox + 77} 37`,
          `C ${ox + 71} 37 ${ox + 68} 41 ${ox + 68} 51`,
          `L ${ox + 68} 292`,
          `C ${ox + 68} 300 ${ox + 73} 304 ${ox + 80} 304`,
          `L ${ox + 82} 304`,
          `A 8 8 0 0 1 ${ox + 82} 320`,
          `L ${ox + 32} 320`,
          `A 8 8 0 0 1 ${ox + 32} 304`,
          `L ${ox + 34} 304`,
          `C ${ox + 41} 304 ${ox + 46} 300 ${ox + 46} 292`,
          `L ${ox + 46} 51`,
          `C ${ox + 46} 41 ${ox + 43} 37 ${ox + 37} 37`,
          `C ${ox + 27} 37 ${ox + 21} 42 ${ox + 19} 55`,
          `C ${ox + 18} 63 ${ox + 15} 68 ${ox + 10} 68`,
          `C ${ox + 5} 68 ${ox} 65 ${ox} 58`,
          `L ${ox} 28`,
          `Q ${ox} 20 ${ox + 8} 20 Z`,
        ].join(' ');
      })(),
    },
    {
      id: 'H',
      d: (() => {
        const ox = 150;
        return [
          `M ${ox + 8} 20`,
          `L ${ox + 46} 20`,
          `A 8 8 0 0 1 ${ox + 46} 36`,
          `L ${ox + 45} 36`,
          `C ${ox + 40} 36 ${ox + 38} 40 ${ox + 38} 48`,
          `L ${ox + 38} 158`,
          `L ${ox + 80} 158`,
          `L ${ox + 80} 48`,
          `C ${ox + 80} 40 ${ox + 78} 36 ${ox + 73} 36`,
          `L ${ox + 72} 36`,
          `A 8 8 0 0 1 ${ox + 72} 20`,
          `L ${ox + 110} 20`,
          `A 8 8 0 0 1 ${ox + 110} 36`,
          `L ${ox + 109} 36`,
          `C ${ox + 104} 36 ${ox + 102} 40 ${ox + 102} 48`,
          `L ${ox + 102} 292`,
          `C ${ox + 102} 300 ${ox + 104} 304 ${ox + 109} 304`,
          `L ${ox + 110} 304`,
          `A 8 8 0 0 1 ${ox + 110} 320`,
          `L ${ox + 72} 320`,
          `A 8 8 0 0 1 ${ox + 72} 304`,
          `L ${ox + 73} 304`,
          `C ${ox + 78} 304 ${ox + 80} 300 ${ox + 80} 292`,
          `L ${ox + 80} 175`,
          `L ${ox + 38} 175`,
          `L ${ox + 38} 292`,
          `C ${ox + 38} 300 ${ox + 40} 304 ${ox + 45} 304`,
          `L ${ox + 46} 304`,
          `A 8 8 0 0 1 ${ox + 46} 320`,
          `L ${ox + 8} 320`,
          `A 8 8 0 0 1 ${ox + 8} 304`,
          `L ${ox + 9} 304`,
          `C ${ox + 14} 304 ${ox + 16} 300 ${ox + 16} 292`,
          `L ${ox + 16} 48`,
          `C ${ox + 16} 40 ${ox + 14} 36 ${ox + 9} 36`,
          `L ${ox + 8} 36`,
          `A 8 8 0 0 1 ${ox + 8} 20 Z`,
        ].join(' ');
      })(),
    },
    {
      id: 'A',
      evenOdd: true,
      d: (() => {
        const ox = 288;
        const outer = [
          `M ${ox + 59} 14`,
          `C ${ox + 64} 14 ${ox + 66} 18 ${ox + 67} 26`,
          `L ${ox + 101} 292`,
          `C ${ox + 102} 300 ${ox + 105} 304 ${ox + 109} 304`,
          `L ${ox + 110} 304`,
          `A 8 8 0 0 1 ${ox + 110} 320`,
          `L ${ox + 72} 320`,
          `A 8 8 0 0 1 ${ox + 72} 304`,
          `L ${ox + 73} 304`,
          `C ${ox + 78} 304 ${ox + 80} 300 ${ox + 79} 292`,
          `L ${ox + 72} 218`,
          `L ${ox + 46} 218`,
          `L ${ox + 39} 292`,
          `C ${ox + 38} 300 ${ox + 40} 304 ${ox + 45} 304`,
          `L ${ox + 46} 304`,
          `A 8 8 0 0 1 ${ox + 46} 320`,
          `L ${ox + 8} 320`,
          `A 8 8 0 0 1 ${ox + 8} 304`,
          `L ${ox + 9} 304`,
          `C ${ox + 13} 304 ${ox + 16} 300 ${ox + 17} 292`,
          `L ${ox + 51} 26`,
          `C ${ox + 52} 18 ${ox + 54} 14 ${ox + 59} 14 Z`,
        ].join(' ');

        const innerHole = [
          `M ${ox + 59} 82`,
          `L ${ox + 47.5} 201`,
          `L ${ox + 70.5} 201 Z`,
        ].join(' ');

        return `${outer} ${innerHole}`;
      })(),
    },
    {
      id: 'N',
      d: (() => {
        const ox = 426;
        return [
          `M ${ox + 8} 20`,
          `L ${ox + 40} 20`,
          `C ${ox + 45} 20 ${ox + 47} 24 ${ox + 49} 34`,
          `L ${ox + 81} 206`,
          `L ${ox + 81} 48`,
          `C ${ox + 81} 40 ${ox + 79} 36 ${ox + 74} 36`,
          `L ${ox + 72} 36`,
          `A 8 8 0 0 1 ${ox + 72} 20`,
          `L ${ox + 110} 20`,
          `A 8 8 0 0 1 ${ox + 110} 36`,
          `L ${ox + 109} 36`,
          `C ${ox + 104} 36 ${ox + 102} 40 ${ox + 102} 48`,
          `L ${ox + 102} 312`,
          `C ${ox + 102} 321 ${ox + 98} 326 ${ox + 92} 326`,
          `C ${ox + 87} 326 ${ox + 83} 320 ${ox + 81} 308`,
          `L ${ox + 37} 74`,
          `L ${ox + 37} 292`,
          `C ${ox + 37} 300 ${ox + 39} 304 ${ox + 44} 304`,
          `L ${ox + 46} 304`,
          `A 8 8 0 0 1 ${ox + 46} 320`,
          `L ${ox + 8} 320`,
          `A 8 8 0 0 1 ${ox + 8} 304`,
          `L ${ox + 9} 304`,
          `C ${ox + 14} 304 ${ox + 16} 300 ${ox + 16} 292`,
          `L ${ox + 16} 48`,
          `C ${ox + 16} 40 ${ox + 14} 36 ${ox + 9} 36`,
          `L ${ox + 8} 36`,
          `A 8 8 0 0 1 ${ox + 8} 20 Z`,
        ].join(' ');
      })(),
    },
    {
      id: 'K',
      d: (() => {
        const ox = 564;
        return [
          `M ${ox + 8} 20`,
          `L ${ox + 46} 20`,
          `A 8 8 0 0 1 ${ox + 46} 36`,
          `L ${ox + 45} 36`,
          `C ${ox + 40} 36 ${ox + 38} 40 ${ox + 38} 48`,
          `L ${ox + 38} 154`,
          `L ${ox + 77} 46`,
          `C ${ox + 79} 40 ${ox + 77} 36 ${ox + 72} 36`,
          `L ${ox + 70} 36`,
          `A 8 8 0 0 1 ${ox + 70} 20`,
          `L ${ox + 110} 20`,
          `A 8 8 0 0 1 ${ox + 110} 36`,
          `L ${ox + 108} 36`,
          `C ${ox + 102} 36 ${ox + 100} 40 ${ox + 97} 48`,
          `L ${ox + 58} 150`,
          `L ${ox + 100} 292`,
          `C ${ox + 102} 300 ${ox + 105} 304 ${ox + 109} 304`,
          `L ${ox + 110} 304`,
          `A 8 8 0 0 1 ${ox + 110} 320`,
          `L ${ox + 72} 320`,
          `A 8 8 0 0 1 ${ox + 72} 304`,
          `L ${ox + 73} 304`,
          `C ${ox + 78} 304 ${ox + 80} 300 ${ox + 78} 292`,
          `L ${ox + 43} 174`,
          `L ${ox + 38} 186`,
          `L ${ox + 38} 292`,
          `C ${ox + 38} 300 ${ox + 40} 304 ${ox + 45} 304`,
          `L ${ox + 46} 304`,
          `A 8 8 0 0 1 ${ox + 46} 320`,
          `L ${ox + 8} 320`,
          `A 8 8 0 0 1 ${ox + 8} 304`,
          `L ${ox + 9} 304`,
          `C ${ox + 14} 304 ${ox + 16} 300 ${ox + 16} 292`,
          `L ${ox + 16} 48`,
          `C ${ox + 16} 40 ${ox + 14} 36 ${ox + 9} 36`,
          `L ${ox + 8} 36`,
          `A 8 8 0 0 1 ${ox + 8} 20 Z`,
        ].join(' ');
      })(),
    },
    {
      id: 'Y',
      d: (() => {
        const ox = 758;
        return [
          `M ${ox + 8} 20`,
          `L ${ox + 44} 20`,
          `A 8 8 0 0 1 ${ox + 44} 36`,
          `L ${ox + 42} 36`,
          `C ${ox + 37} 36 ${ox + 36} 40 ${ox + 38} 48`,
          `L ${ox + 59} 148`,
          `L ${ox + 80} 48`,
          `C ${ox + 82} 40 ${ox + 81} 36 ${ox + 76} 36`,
          `L ${ox + 74} 36`,
          `A 8 8 0 0 1 ${ox + 74} 20`,
          `L ${ox + 110} 20`,
          `A 8 8 0 0 1 ${ox + 110} 36`,
          `L ${ox + 108} 36`,
          `C ${ox + 103} 36 ${ox + 100} 40 ${ox + 98} 48`,
          `L ${ox + 70} 174`,
          `L ${ox + 70} 292`,
          `C ${ox + 70} 300 ${ox + 72} 304 ${ox + 78} 304`,
          `L ${ox + 80} 304`,
          `A 8 8 0 0 1 ${ox + 80} 320`,
          `L ${ox + 38} 320`,
          `A 8 8 0 0 1 ${ox + 38} 304`,
          `L ${ox + 40} 304`,
          `C ${ox + 46} 304 ${ox + 48} 300 ${ox + 48} 292`,
          `L ${ox + 48} 174`,
          `L ${ox + 20} 48`,
          `C ${ox + 18} 40 ${ox + 15} 36 ${ox + 10} 36`,
          `L ${ox + 8} 36`,
          `A 8 8 0 0 1 ${ox + 8} 20 Z`,
        ].join(' ');
      })(),
    },
    {
      id: 'O',
      evenOdd: true,
      d: (() => {
        const ox = 890;
        const outer = [
          `M ${ox + 55} 14`,
          `C ${ox + 87} 14 ${ox + 104} 36 ${ox + 104} 84`,
          `L ${ox + 104} 256`,
          `C ${ox + 104} 304 ${ox + 87} 326 ${ox + 55} 326`,
          `C ${ox + 23} 326 ${ox + 6} 304 ${ox + 6} 256`,
          `L ${ox + 6} 84`,
          `C ${ox + 6} 36 ${ox + 23} 14 ${ox + 55} 14 Z`,
        ].join(' ');

        const inner = [
          `M ${ox + 55} 32`,
          `C ${ox + 37} 32 ${ox + 28} 49 ${ox + 28} 86`,
          `L ${ox + 28} 254`,
          `C ${ox + 28} 291 ${ox + 37} 308 ${ox + 55} 308`,
          `C ${ox + 73} 308 ${ox + 82} 291 ${ox + 82} 254`,
          `L ${ox + 82} 86`,
          `C ${ox + 82} 49 ${ox + 73} 32 ${ox + 55} 32 Z`,
        ].join(' ');

        return `${outer} ${inner}`;
      })(),
    },
    {
      id: 'U',
      d: (() => {
        const ox = 1018;
        return [
          `M ${ox + 8} 20`,
          `L ${ox + 46} 20`,
          `A 8 8 0 0 1 ${ox + 46} 36`,
          `L ${ox + 45} 36`,
          `C ${ox + 40} 36 ${ox + 38} 40 ${ox + 38} 48`,
          `L ${ox + 38} 252`,
          `C ${ox + 38} 290 ${ox + 46} 308 ${ox + 59} 308`,
          `C ${ox + 72} 308 ${ox + 80} 290 ${ox + 80} 252`,
          `L ${ox + 80} 48`,
          `C ${ox + 80} 40 ${ox + 78} 36 ${ox + 73} 36`,
          `L ${ox + 72} 36`,
          `A 8 8 0 0 1 ${ox + 72} 20`,
          `L ${ox + 110} 20`,
          `A 8 8 0 0 1 ${ox + 110} 36`,
          `L ${ox + 109} 36`,
          `C ${ox + 104} 36 ${ox + 102} 40 ${ox + 102} 48`,
          `L ${ox + 102} 254`,
          `C ${ox + 102} 304 ${ox + 86} 326 ${ox + 59} 326`,
          `C ${ox + 32} 326 ${ox + 16} 304 ${ox + 16} 254`,
          `L ${ox + 16} 48`,
          `C ${ox + 16} 40 ${ox + 14} 36 ${ox + 9} 36`,
          `L ${ox + 8} 36`,
          `A 8 8 0 0 1 ${ox + 8} 20 Z`,
        ].join(' ');
      })(),
    },
  ];
}

/**
 * Generates a seamless repeating cosine wave path across multiple periods.
 * Uses C1-continuous cubic Bezier handles (k = 1 - 2/pi ≈ 0.3634) so horizontal
 * translateX(-period) loops pixel-seamlessly.
 */
function buildSeamlessWavePath(period: number, periodsCount: number, amplitude: number, bottomY: number): string {
  const half = period / 2;
  const k = 0.3634;
  const c1 = Math.round(half * k);
  const c2 = Math.round(half * (1 - k));
  const segments: string[] = [`M 0 ${-amplitude}`];

  for (let i = 0; i < periodsCount; i++) {
    const x0 = i * period;
    const xMid = x0 + half;
    const xEnd = x0 + period;
    segments.push(
      `C ${x0 + c1} ${-amplitude} ${x0 + c2} ${amplitude} ${xMid} ${amplitude}`,
      `C ${xMid + c1} ${amplitude} ${xMid + c2} ${-amplitude} ${xEnd} ${-amplitude}`
    );
  }

  const totalWidth = period * periodsCount;
  segments.push(`L ${totalWidth} ${bottomY}`, `L 0 ${bottomY}`, 'Z');
  return segments.join(' ');
}

const GLYPHS = buildThankYouGlyphs();
const FRONT_WAVE_PATH = buildSeamlessWavePath(580, 4, 24, 440);
const BACK_WAVE_PATH = buildSeamlessWavePath(680, 4, 26, 440);

export const ThankYouWave: React.FC<ThankYouWaveProps> = ({ reducedMotion = false }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const animate = inView && !reducedMotion;

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="Thank you"
      className="relative w-[80%] sm:w-[70%] max-w-[820px] mx-auto pt-6 sm:pt-8 pb-1 select-none"
    >
      <svg
        viewBox="0 0 1148 340"
        className="w-full h-auto block overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="thank-you-letter-clip" clipPathUnits="userSpaceOnUse">
            {GLYPHS.map((glyph) => (
              <path
                key={glyph.id}
                d={glyph.d}
                clipRule={glyph.evenOdd ? 'evenodd' : 'nonzero'}
              />
            ))}
          </clipPath>

          <linearGradient id="thank-you-front-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DFDDD7" />
            <stop offset="55%" stopColor="#C9C7C1" />
            <stop offset="100%" stopColor="#A6A59F" />
          </linearGradient>

          <linearGradient id="thank-you-back-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#72716D" />
            <stop offset="100%" stopColor="#53524E" />
          </linearGradient>
        </defs>

        {/* Ghosted unfilled letter silhouettes */}
        <g>
          {GLYPHS.map((glyph) => (
            <path
              key={glyph.id}
              d={glyph.d}
              fill="#171719"
              fillRule={glyph.evenOdd ? 'evenodd' : 'nonzero'}
              stroke="rgba(239, 237, 232, 0.14)"
              strokeWidth="1.5"
            />
          ))}
        </g>

        {/* Dual liquid waves clipped inside THANK YOU letterforms */}
        <g clipPath="url(#thank-you-letter-clip)">
          {reducedMotion ? (
            <rect x="0" y="0" width="1148" height="340" fill="url(#thank-you-front-fill)" />
          ) : (
            <g className={animate ? 'thank-you-fill-rise' : 'thank-you-fill-idle'}>
              {/* Back translucent wave */}
              <g className={animate ? 'thank-you-wave-back' : undefined}>
                <path d={BACK_WAVE_PATH} fill="url(#thank-you-back-fill)" />
              </g>

              {/* Front luminous wave */}
              <g className={animate ? 'thank-you-wave-front' : undefined}>
                <path d={FRONT_WAVE_PATH} fill="url(#thank-you-front-fill)" />
              </g>
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
