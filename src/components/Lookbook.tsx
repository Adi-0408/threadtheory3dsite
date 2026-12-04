import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from 'lucide-react';
import { PRODUCTS, Product } from '../data/products';
import { Garment } from './Garment';
import { CursorMode } from './Cursor';

gsap.registerPlugin(ScrollTrigger);

interface LookbookProps {
  onSelectProduct: (product: Product) => void;
  reducedMotion: boolean;
  onCursorMode: (mode: CursorMode) => void;
}

const LOOKBOOK_NOTES: Record<string, { plate: string; location: string; note: string }> = {
  'nocturne-wing-tee': {
    plate: 'PLATE 01',
    location: 'PALAIS DE TOKYO · 23:40',
    note: 'Heavyweight 310gsm cotton jersey beneath brushed concrete lighting.',
  },
  'riviera-bowling-shirt': {
    plate: 'PLATE 02',
    location: 'CAP FERRAT · DUSK',
    note: 'Fluid burgundy viscose crepe with cream piping catching late evening air.',
  },
  'verdant-stripe-shirt': {
    plate: 'PLATE 03',
    location: 'GALERIE VIVIENNE · 09:15',
    note: 'High-twist Japanese poplin engineered with vertical forest stripe geometry.',
  },
  'willow-botanical-shirt': {
    plate: 'PLATE 04',
    location: 'JARDIN DU PALAIS · NOON',
    note: 'Sun-washed Belgian flax linen embroidered with trailing olive willow motifs.',
  },
  'hanami-night-shirt': {
    plate: 'PLATE 05',
    location: 'HIGASHIYAMA · MIDNIGHT',
    note: 'Silk-modal twill printed in crisp moonlit monochrome blossom studies.',
  },
  'bloodline-tee': {
    plate: 'PLATE 06',
    location: 'ATELIER BASTILLE · 01:10',
    note: 'Enzymatic carbon jersey bisected by crimson thorn and arterial linework.',
  },
};

export const Lookbook: React.FC<LookbookProps> = ({
  onSelectProduct,
  reducedMotion,
  onCursorMode,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const track = trackRef.current;
    if (!wrapper || !track || reducedMotion) return;

    const getScrollDist = () => Math.max(0, track.scrollWidth - window.innerWidth + 80);

    const ctx = gsap.context(() => {
      const tween = gsap.to(track, {
        x: () => -getScrollDist(),
        ease: 'none',
        scrollTrigger: {
          trigger: wrapper,
          pin: true,
          scrub: 0.85,
          invalidateOnRefresh: true,
          end: () => `+=${Math.max(900, getScrollDist())}`,
        },
      });

      // Clip-path architectural reveals per plate across every screen width
      gsap.utils.toArray<HTMLElement>('.lookbook-clip-frame').forEach((frame, idx) => {
        if (idx === 0) return;
        gsap.fromTo(
          frame,
          { clipPath: 'inset(8% 10% 8% 10% round 18px)' },
          {
            clipPath: 'inset(0% 0% 0% 0% round 18px)',
            ease: 'power2.out',
            scrollTrigger: {
              trigger: frame,
              containerAnimation: tween,
              start: 'left 88%',
              end: 'left 45%',
              scrub: true,
            },
          }
        );
      });
    }, wrapperRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="lookbook"
      ref={wrapperRef}
      data-cursor-surface="dark"
      className="relative w-full bg-[#121213] text-[#EFEDE8] border-t border-white/10 overflow-hidden"
    >
      {/* Editorial Header Band */}
      <div className="pt-20 sm:pt-24 pb-6 px-5 sm:px-10 max-w-[1680px] mx-auto flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.26em] text-[#EFEDE8]/55">
            CAMPAIGN 01 · FULL-BLEED ARCHIVE
          </p>
          <h2 className="mt-2 font-expanded text-3xl sm:text-5xl font-semibold tracking-tight">
            SHOWROOM LOOKBOOK
          </h2>
        </div>
        <p className="font-mono-tech text-[10.5px] uppercase tracking-[0.2em] text-[#EFEDE8]/60">
          SCROLL TO TRAVERSE PLATES (01 — 06)
        </p>
      </div>

      {/* Unified Horizontal Pinned Gallery Track across Desktop, Tablet, and Phone */}
      <div
        ref={trackRef}
        className="flex flex-nowrap overflow-visible gap-6 sm:gap-10 px-5 sm:px-10 pb-16 pt-4 will-change-transform"
      >
        {PRODUCTS.map((product) => {
          const meta = LOOKBOOK_NOTES[product.id];
          const isLightPlate = !product.theme.isDark;
          return (
            <article
              key={product.id}
              data-cursor-surface={product.theme.isDark ? 'dark' : 'light'}
              className="lookbook-clip-frame snap-center shrink-0 w-[86vw] sm:w-[70vw] md:w-[58vw] lg:w-[46vw] h-[64svh] min-h-[450px] max-h-[640px] rounded-2xl relative overflow-hidden border border-white/12 flex flex-col justify-between p-6 sm:p-8 group"
              style={{
                backgroundColor: product.theme.background,
                color: product.theme.textPrimary,
              }}
            >
              {/* Pattern & Vignette */}
              {product.theme.pattern === 'stripes' && (
                <div aria-hidden="true" className="pointer-events-none absolute inset-0 pattern-verdant-stripes" />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{ background: product.theme.vignette }}
              />

              {/* Giant Plate Wordmark */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden select-none"
              >
                <span
                  className="font-expanded font-bold uppercase text-[14vw] md:text-[8.5vw] leading-none tracking-tight whitespace-nowrap"
                  style={{ color: product.theme.wordmarkColor }}
                >
                  {product.shortWordmark}
                </span>
              </div>

              {/* Plate Metadata Header */}
              <div className="relative z-10 flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-[0.2em]">
                <span>{meta.plate}</span>
                <span className="opacity-70">{meta.location}</span>
              </div>

              {/* Front + Back Editorial Dual Study */}
              <div className="relative z-10 flex-1 flex items-center justify-center gap-2 sm:gap-6 my-2 overflow-hidden">
                <div className="w-[48%] max-w-[230px] h-full flex items-center justify-center transition-transform duration-700 group-hover:scale-105">
                  <Garment product={product} side="front" showHanger showShadow className="w-full h-full" />
                </div>
                <div className="hidden sm:flex w-[38%] max-w-[185px] h-[86%] items-center justify-center opacity-80 transition-transform duration-700 group-hover:translate-x-1">
                  <Garment product={product} side="back" showHanger showShadow className="w-full h-full" />
                </div>
              </div>

              {/* Plate Bottom Bar */}
              <div className="relative z-10 flex items-end justify-between gap-4 pt-4 border-t border-current/15">
                <div>
                  <h3 className="font-expanded text-lg sm:text-xl font-semibold leading-tight">
                    {product.name}
                  </h3>
                  <p className="mt-1 text-xs opacity-75 max-w-sm line-clamp-2">{meta.note}</p>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  onMouseEnter={() => onCursorMode('pointer')}
                  onMouseLeave={() => onCursorMode('default')}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full font-mono-tech text-[10px] uppercase tracking-[0.18em] transition-colors ${
                    isLightPlate
                      ? 'bg-[#141414] text-[#EFEDE8] hover:bg-black'
                      : 'bg-[#F4F1EA] text-[#141414] hover:bg-white'
                  }`}
                >
                  <span>Inspect</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
