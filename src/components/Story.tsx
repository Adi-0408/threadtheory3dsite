import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from 'framer-motion';
import { PRODUCTS, Product } from '../data/products';
import { FlippableGarment } from './FlippableGarment';
import { CursorMode } from './Cursor';

gsap.registerPlugin(ScrollTrigger);

interface StoryProps {
  onSelectProduct: (product: Product) => void;
  reducedMotion: boolean;
  onCursorMode: (mode: CursorMode) => void;
}

const ATELIER_SPECS = [
  { code: '01', label: 'Pattern Architecture', value: 'Suspended 3D Block' },
  { code: '02', label: 'Textile Weights', value: '130 — 310 GSM' },
  { code: '03', label: 'Tailoring Seam Density', value: '20 Stitches / Inch' },
  { code: '04', label: 'Atelier Origin', value: 'Paris · Kyoto · Lyon' },
];

const ATELIER_PILLARS = [
  {
    index: '01',
    title: 'ARCHITECTURE IN MOTION',
    metric: '140–310 GSM',
    copy: 'Every silhouette begins suspended in space rather than folded flat. We engineer collar roll, shoulder pitch, and gravity drape around natural movement.',
    productIndex: 1, // Riviera
    caption: 'French Viscose Crepe · Contrast Piping Detail',
  },
  {
    index: '02',
    title: 'TACTILE PRECISION',
    metric: '20 SPI SEAMS',
    copy: 'From yarn-dyed Japanese cotton poplin to washed Belgian flax linen, each textile is selected for acoustic stillness, crisp structure, and longevity.',
    productIndex: 2, // Verdant
    caption: 'Yarn-Dyed Forest Poplin · French Placket',
  },
  {
    index: '03',
    title: 'ORNAMENT & STILLNESS',
    metric: 'LIMITED EDITIONS',
    copy: 'Metallic gothic iconography, chain-stitch botanicals, and monochrome Kyoto woodblock prints coexist inside one quiet architectural language.',
    productIndex: 4, // Hanami
    caption: 'Discharge Silk-Modal Twill · Nocturne Archive',
  },
];

export const Story: React.FC<StoryProps> = ({
  onSelectProduct,
  reducedMotion,
  onCursorMode,
}) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [hoveredPillar, setHoveredPillar] = useState<string | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    const ctx = gsap.context(() => {
      // Masked baseline upward sweep for display headline lines
      gsap.from('.story-line-inner', {
        yPercent: 112,
        opacity: 0,
        duration: 1.05,
        ease: 'power3.out',
        stagger: 0.14,
        scrollTrigger: {
          trigger: el,
          start: 'top 84%',
          once: true,
        },
      });

      // Staggered editorial copy & eyebrow reveal
      gsap.from('.story-reveal', {
        y: 28,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        stagger: 0.1,
        scrollTrigger: {
          trigger: el,
          start: 'top 82%',
          once: true,
        },
      });

      // Architectural hairline divider draws horizontally
      gsap.from('.story-rule-draw', {
        scaleX: 0,
        transformOrigin: 'left center',
        duration: 1.15,
        ease: 'power3.inOut',
        scrollTrigger: {
          trigger: el,
          start: 'top 78%',
          once: true,
        },
      });

      // Staggered Atelier Spec Ribbon
      gsap.from('.story-spec-item', {
        y: 24,
        opacity: 0,
        duration: 0.75,
        ease: 'power3.out',
        stagger: 0.08,
        scrollTrigger: {
          trigger: '.story-spec-grid',
          start: 'top 88%',
          once: true,
        },
      });

      // Staggered Pillar Card Entrance
      gsap.from('.story-card-enter', {
        y: 48,
        opacity: 0,
        scale: 0.97,
        duration: 0.95,
        ease: 'power3.out',
        stagger: 0.14,
        scrollTrigger: {
          trigger: '.story-pillars-grid',
          start: 'top 86%',
          once: true,
        },
      });

      // Silky vertical scroll parallax on cards + subtle counter-parallax on garments inside
      gsap.utils.toArray<HTMLElement>('.story-parallax-card').forEach((card, i) => {
        const yRange = i === 1 ? -20 : 28;
        gsap.fromTo(
          card,
          { y: yRange },
          {
            y: -yRange,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.9,
            },
          }
        );
      });

      gsap.utils.toArray<HTMLElement>('.story-garment-parallax').forEach((item) => {
        gsap.fromTo(
          item,
          { y: -12, scale: 0.98 },
          {
            y: 12,
            scale: 1.03,
            ease: 'none',
            scrollTrigger: {
              trigger: item,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.9,
            },
          }
        );
      });

      // Bottom manifesto strip entrance
      gsap.from('.story-manifesto-strip', {
        y: 24,
        opacity: 0,
        duration: 0.9,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: '.story-manifesto-strip',
          start: 'top 92%',
          once: true,
        },
      });
    }, el);

    const refreshId = window.setTimeout(() => ScrollTrigger.refresh(), 180);

    return () => {
      window.clearTimeout(refreshId);
      ctx.revert();
    };
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="story"
      data-cursor-surface="light"
      className="relative w-full bg-[#EFEDE8] text-[#141414] border-t border-[#141414]/12 pt-28 sm:pt-32 pb-24 sm:pb-32 px-5 sm:px-10 overflow-hidden"
    >
      {/* Architectural vertical rules */}
      <div className="pointer-events-none absolute inset-y-0 left-[12%] w-px bg-[#141414]/[0.055]" />
      <div className="pointer-events-none absolute inset-y-0 right-[12%] w-px bg-[#141414]/[0.055]" />

      <div className="relative z-10 max-w-[1440px] mx-auto">
        {/* Top Editorial Manifesto Header */}
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-14">
          <div className="lg:col-span-8">
            <p className="story-reveal font-mono-tech text-[11px] uppercase tracking-[0.26em] text-[#63615C]">
              OUR STORY · ATELIER PHILOSOPHY
            </p>
            <h2 className="mt-4 font-expanded text-3xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.05] tracking-tight">
              <span className="block overflow-hidden">
                <span className="story-line-inner block will-change-transform">
                  Wear Your Difference.
                </span>
              </span>
              <span className="block overflow-hidden mt-1">
                <span className="story-line-inner block text-[#141414]/45 will-change-transform">
                  Garments Built as Quiet Architecture.
                </span>
              </span>
            </h2>
          </div>

          <div className="lg:col-span-4">
            <p className="story-reveal text-sm sm:text-[15px] leading-relaxed text-[#4F4D48]">
              Founded between Paris and Tokyo, THREAD THEORY rejects disposable seasonal clutter.
              Every release is presented as a physical gallery — six essential silhouettes engineered
              from heavy jersey, French viscose crepe, Japanese poplin, and washed linen.
            </p>
          </div>

          {/* Animated horizontal hairline rule */}
          <div className="story-rule-draw absolute inset-x-0 bottom-0 h-px bg-[#141414]/15" />
        </div>

        {/* Animated Atelier Spec Ribbon */}
        <div className="story-spec-grid grid grid-cols-2 lg:grid-cols-4 gap-6 py-8 border-b border-[#141414]/10">
          {ATELIER_SPECS.map((spec) => (
            <div key={spec.code} className="story-spec-item flex flex-col gap-1">
              <span className="font-mono-tech text-[9.5px] uppercase tracking-[0.22em] text-[#63615C]">
                {spec.code} / {spec.label}
              </span>
              <span className="font-display text-sm sm:text-base font-medium tracking-tight text-[#141414]">
                {spec.value}
              </span>
            </div>
          ))}
        </div>

        {/* Three Parallax Atelier Study Pillars */}
        <div className="story-pillars-grid mt-14 sm:mt-20 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10">
          {ATELIER_PILLARS.map((pillar) => {
            const specimen = PRODUCTS[pillar.productIndex];
            const isHovered = hoveredPillar === pillar.index;
            return (
              <div key={pillar.index} className="story-card-enter">
                <article
                  onMouseEnter={() => setHoveredPillar(pillar.index)}
                  onMouseLeave={() => setHoveredPillar((prev) => (prev === pillar.index ? null : prev))}
                  className="story-parallax-card flex flex-col justify-between rounded-2xl border border-[#141414]/12 bg-[#E8E5DE]/70 p-6 sm:p-7 transition-colors duration-500 hover:border-[#141414]/28"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono-tech text-[10.5px] uppercase tracking-[0.2em] text-[#63615C]">
                      <span>{pillar.index}</span>
                      <span>{pillar.metric}</span>
                    </div>

                    {/* Garment Study Viewport with Interactive Hover Flip + Gentle Ambient Float */}
                    <button
                      type="button"
                      onClick={() => onSelectProduct(specimen)}
                      onMouseEnter={() => onCursorMode('view')}
                      onMouseLeave={() => onCursorMode('default')}
                      aria-label={`Inspect ${specimen.name}`}
                      data-cursor-surface={specimen.theme.isDark ? 'dark' : 'light'}
                      className="mt-5 w-full aspect-[4/4.3] rounded-xl border border-[#141414]/10 relative overflow-hidden flex items-center justify-center p-4 group transition-transform duration-500 hover:scale-[1.012]"
                      style={{
                        backgroundColor: specimen.theme.background,
                      }}
                    >
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 opacity-85"
                        style={{ background: specimen.theme.vignette }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute font-expanded text-5xl font-bold uppercase tracking-tight select-none transition-transform duration-700 group-hover:scale-105"
                        style={{ color: specimen.theme.wordmarkColor }}
                      >
                        {specimen.shortWordmark}
                      </span>

                      <span
                        aria-hidden="true"
                        className="absolute top-3 right-3 z-20 px-2 py-0.5 rounded-full border border-white/15 bg-black/25 backdrop-blur-xs font-mono-tech text-[8.5px] uppercase tracking-[0.18em] text-[#F4F1EA]/80"
                      >
                        {isHovered ? 'Back' : 'Front'}
                      </span>

                      <div className="story-garment-parallax relative z-10 w-[78%] h-[88%] will-change-transform">
                        <motion.div
                          animate={
                            reducedMotion
                              ? undefined
                              : {
                                  y: [-3, 3, -3],
                                  rotate: [-0.6, 0.6, -0.6],
                                }
                          }
                          transition={{
                            duration: 5.5 + pillar.productIndex * 0.6,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                          style={{ transformOrigin: '50% 8px' }}
                          className="w-full h-full"
                        >
                          <FlippableGarment
                            product={specimen}
                            side={isHovered ? 'back' : 'front'}
                            reducedMotion={reducedMotion}
                            className="w-full h-full"
                          />
                        </motion.div>
                      </div>
                    </button>

                    <h3 className="mt-6 font-expanded text-lg font-semibold tracking-tight">
                      {pillar.title}
                    </h3>
                    <p className="mt-2.5 text-[13px] leading-relaxed text-[#4F4D48]">
                      {pillar.copy}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[#141414]/10 flex items-center justify-between">
                    <span className="font-mono-tech text-[9.5px] uppercase tracking-[0.14em] text-[#63615C]">
                      {pillar.caption}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectProduct(specimen)}
                      onMouseEnter={() => onCursorMode('pointer')}
                      onMouseLeave={() => onCursorMode('default')}
                      className="editorial-link font-mono-tech text-[10px] uppercase tracking-[0.16em] font-medium"
                    >
                      Inspect →
                    </button>
                  </div>
                </article>
              </div>
            );
          })}
        </div>

        {/* Bottom Architectural Manifesto Bridge */}
        <div className="story-manifesto-strip mt-16 sm:mt-20 pt-8 border-t border-[#141414]/12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono-tech text-[10px] uppercase tracking-[0.22em] text-[#63615C]">
          <span>DESIGNED IN PARIS · MILLED IN JAPAN &amp; FRANCE</span>
          <span>SUSPENDED SILHOUETTES · SEASON 01</span>
        </div>
      </div>
    </section>
  );
};
