import React, { useId, useState } from 'react';
import { Product } from '../data/products';
import { AVAILABLE_SOURCE_ASSETS } from '../data/assetManifest';

interface GarmentProps {
  product: Product;
  side: 'front' | 'back';
  className?: string;
  showHanger?: boolean;
  showShadow?: boolean;
  lightIntensity?: number; // 0..1 subtle studio shading shift during flip
}

/**
 * Shared SVG filter & gradient definitions mounted once in App so
 * feTurbulence fabric textures & metallic chrome gradients render cleanly at 60fps.
 */
export const GarmentGlobalDefs: React.FC = () => (
  <svg
    aria-hidden="true"
    width="0"
    height="0"
    style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}
  >
    <defs>
      {/* Cotton / Viscose subtle woven fabric texture */}
      <filter id="tt-fabric-weave" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.65 0.65"
          numOctaves="3"
          seed="7"
          result="noise"
        />
        <feColorMatrix
          type="matrix"
          values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.085 0"
          in="noise"
          result="softNoise"
        />
        <feComposite in="softNoise" in2="SourceGraphic" operator="atop" />
      </filter>

      {/* Linen slub weave texture (slightly coarser directional threads) */}
      <filter id="tt-linen-slub" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.22 0.85"
          numOctaves="2"
          seed="14"
          result="slub"
        />
        <feColorMatrix
          type="matrix"
          values="0 0 0 0 0.45  0 0 0 0 0.42  0 0 0 0 0.34  0 0 0 0.11 0"
          in="slub"
          result="tintedSlub"
        />
        <feComposite in="tintedSlub" in2="SourceGraphic" operator="atop" />
      </filter>

      {/* Subtle studio soft shadow behind hanging garments */}
      <filter id="tt-garment-shadow" x="-18%" y="-10%" width="136%" height="130%">
        <feDropShadow dx="0" dy="22" stdDeviation="16" floodColor="#0B0B0A" floodOpacity="0.22" />
        <feDropShadow dx="4" dy="8" stdDeviation="6" floodColor="#0B0B0A" floodOpacity="0.14" />
      </filter>

      {/* Soft Gaussian blur for realistic garment drape folds */}
      <filter id="tt-fold-blur" x="-30%" y="-10%" width="160%" height="120%">
        <feGaussianBlur stdDeviation="5.5" />
      </filter>

      {/* Brushed Chrome Hanger Hook Gradient */}
      <linearGradient id="tt-chrome-hook" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="28%" stopColor="#B8B7B2" />
        <stop offset="52%" stopColor="#F5F4F0" />
        <stop offset="76%" stopColor="#72716D" />
        <stop offset="100%" stopColor="#DCDAD4" />
      </linearGradient>

      {/* Dark Walnut Wood Hanger Shoulder Bar */}
      <linearGradient id="tt-walnut-wood" x1="0%" y1="0%" x2="100%" y2="15%">
        <stop offset="0%" stopColor="#3B291E" />
        <stop offset="28%" stopColor="#5B402F" />
        <stop offset="52%" stopColor="#463022" />
        <stop offset="76%" stopColor="#654936" />
        <stop offset="100%" stopColor="#332218" />
      </linearGradient>

      {/* Gothic Red Chrome Metallic Gradient (Nocturne) */}
      <linearGradient id="tt-crimson-chrome" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#FF7582" />
        <stop offset="24%" stopColor="#D81F31" />
        <stop offset="48%" stopColor="#750B16" />
        <stop offset="72%" stopColor="#EE3A4B" />
        <stop offset="100%" stopColor="#8F0E1B" />
      </linearGradient>

      {/* Arterial Bloodline Crimson Gradient */}
      <linearGradient id="tt-arterial-red" x1="10%" y1="0%" x2="90%" y2="100%">
        <stop offset="0%" stopColor="#EB3343" />
        <stop offset="50%" stopColor="#B81625" />
        <stop offset="100%" stopColor="#730A14" />
      </linearGradient>

      {/* Mother-of-pearl button radial gradient */}
      <radialGradient id="tt-pearl-btn" cx="35%" cy="32%" r="68%">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="48%" stopColor="#EFECE3" />
        <stop offset="82%" stopColor="#CFC9BA" />
        <stop offset="100%" stopColor="#A69F90" />
      </radialGradient>

      {/* Smoked Obsidian button radial gradient */}
      <radialGradient id="tt-dark-btn" cx="35%" cy="32%" r="68%">
        <stop offset="0%" stopColor="#4E515C" />
        <stop offset="50%" stopColor="#262932" />
        <stop offset="100%" stopColor="#101218" />
      </radialGradient>

      {/* Verdant Vertical Poplin Stripe Pattern (Body) */}
      <pattern id="tt-verdant-stripes" width="22" height="22" patternUnits="userSpaceOnUse">
        <rect width="22" height="22" fill="#23492D" />
        <rect x="0" width="3.2" height="22" fill="#EAE5D7" />
        <rect x="6.5" width="1.3" height="22" fill="#5D8464" opacity="0.6" />
        <rect x="11" width="2.4" height="22" fill="#EFEBE0" />
        <rect x="16.5" width="1.1" height="22" fill="#16301D" opacity="0.7" />
      </pattern>

      {/* Verdant Horizontal Yoke Stripe Pattern (Back Yoke) */}
      <pattern
        id="tt-verdant-stripes-yoke"
        width="22"
        height="22"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(90)"
      >
        <rect width="22" height="22" fill="#23492D" />
        <rect x="0" width="3.2" height="22" fill="#EAE5D7" />
        <rect x="6.5" width="1.3" height="22" fill="#5D8464" opacity="0.6" />
        <rect x="11" width="2.4" height="22" fill="#EFEBE0" />
      </pattern>

      {/* Studio 3D Cylindrical Garment Volume Shading */}
      <linearGradient id="tt-volume-shading" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#000000" stopOpacity="0.22" />
        <stop offset="18%" stopColor="#FFFFFF" stopOpacity="0.06" />
        <stop offset="46%" stopColor="#FFFFFF" stopOpacity="0.1" />
        <stop offset="78%" stopColor="#000000" stopOpacity="0.05" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.24" />
      </linearGradient>

      {/* Vertical studio top-light gradient */}
      <linearGradient id="tt-top-studio-light" x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.13" />
        <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.02" />
        <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
      </linearGradient>
    </defs>
  </svg>
);

const PearlButton: React.FC<{ cx: number; cy: number; dark?: boolean; r?: number }> = ({
  cx,
  cy,
  dark = false,
  r = 4.3,
}) => (
  <g>
    <circle cx={cx + 0.7} cy={cy + 1.1} r={r + 0.3} fill="rgba(0,0,0,0.28)" />
    <circle
      cx={cx}
      cy={cy}
      r={r}
      fill={dark ? 'url(#tt-dark-btn)' : 'url(#tt-pearl-btn)'}
      stroke={dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.18)'}
      strokeWidth="0.6"
    />
    <circle
      cx={cx}
      cy={cy}
      r={r * 0.68}
      fill="none"
      stroke={dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}
      strokeWidth="0.5"
    />
    {/* Thread X cross */}
    <path
      d={`M${cx - 1.3} ${cy - 1.3} L${cx + 1.3} ${cy + 1.3} M${cx + 1.3} ${cy - 1.3} L${cx - 1.3} ${cy + 1.3}`}
      stroke={dark ? '#6E7382' : '#B5ADA0'}
      strokeWidth="0.7"
      strokeLinecap="round"
    />
  </g>
);

/** Realistic brushed chrome hanger hook + walnut shoulder bar */
const HangerGraphic: React.FC<{ side: 'front' | 'back' }> = ({ side }) => (
  <g className="garment-hanger">
    {/* Rail mounting clasp / open hook wrapping the horizontal chrome bar at y=10 */}
    <path
      d={
        side === 'front'
          ? 'M 244 10 C 244 1, 259 1, 260 11 C 261 19, 250 22, 250 30 L 250 56'
          : 'M 256 10 C 256 1, 241 1, 240 11 C 239 19, 250 22, 250 30 L 250 56'
      }
      fill="none"
      stroke="url(#tt-chrome-hook)"
      strokeWidth="4.6"
      strokeLinecap="round"
    />
    {/* Specular highlight line along chrome hook */}
    <path
      d={
        side === 'front'
          ? 'M 245.5 9 C 245.5 3, 257.5 3, 258.5 11 C 259 17, 250.5 21, 250.5 30 L 250.5 54'
          : 'M 254.5 9 C 254.5 3, 242.5 3, 241.5 11 C 241 17, 249.5 21, 249.5 30 L 249.5 54'
      }
      fill="none"
      stroke="rgba(255,255,255,0.85)"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    {/* Brushed chrome collar nut */}
    <rect
      x="245.5"
      y="53"
      width="9"
      height="7"
      rx="2"
      fill="url(#tt-chrome-hook)"
      stroke="rgba(0,0,0,0.22)"
      strokeWidth="0.6"
    />
    {/* Walnut shoulder bar */}
    <path
      d="M 250 59 C 228 60, 178 79, 134 99 C 127 102, 127 110, 136 109 C 181 94, 224 76, 250 76 C 276 76, 319 94, 364 109 C 373 110, 373 102, 366 99 C 322 79, 272 60, 250 59 Z"
      fill="url(#tt-walnut-wood)"
      stroke="rgba(0,0,0,0.3)"
      strokeWidth="0.8"
    />
    {/* Chamfered top highlight on wood hanger */}
    <path
      d="M 140 100 C 182 81, 227 63, 250 62 C 273 63, 318 81, 360 100"
      fill="none"
      stroke="rgba(255,235,212,0.26)"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
  </g>
);

const NeckLabel: React.FC<{ dark?: boolean }> = ({ dark = true }) => (
  <g>
    <rect
      x="231"
      y="90"
      width="38"
      height="15"
      rx="1.5"
      fill={dark ? '#18181A' : '#EFECE4'}
      stroke={dark ? 'rgba(255,255,255,0.16)' : 'rgba(20,20,20,0.16)'}
      strokeWidth="0.6"
    />
    <text
      x="250"
      y="99.5"
      textAnchor="middle"
      fontSize="4.6"
      fontWeight="600"
      letterSpacing="0.8"
      fill={dark ? '#ECE9E1' : '#181818'}
      style={{ fontFamily: 'JetBrains Mono, monospace' }}
    >
      THREAD
    </text>
  </g>
);

const LilyMotif: React.FC<{ x: number; y: number; scale?: number; color?: string; rotate?: number }> = ({
  x,
  y,
  scale = 1,
  color = '#EFE5D6',
  rotate = 0,
}) => (
  <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
    {/* Stem & leaves */}
    <path
      d="M 0 36 C -2 24, 1 12, 0 0 M 0 26 C -8 20, -15 21, -18 16 C -11 15, -4 19, 0 24 M 0 18 C 9 12, 16 14, 19 8 C 12 8, 5 12, 0 16"
      fill="none"
      stroke={color}
      strokeWidth="1.45"
      strokeLinecap="round"
    />
    {/* Petals */}
    <path
      d="M 0 0 C -6 -9, -11 -18, -3 -24 C 1 -17, 2 -8, 0 0 Z"
      fill={color}
      opacity="0.92"
    />
    <path
      d="M 0 0 C 7 -9, 13 -16, 6 -23 C 2 -16, 1 -8, 0 0 Z"
      fill={color}
      opacity="0.85"
    />
    <path
      d="M 0 1 C -10 -2, -19 -8, -17 -16 C -10 -12, -5 -6, 0 1 Z"
      fill={color}
      opacity="0.78"
    />
    <path
      d="M 0 1 C 11 -1, 20 -6, 18 -14 C 11 -11, 5 -6, 0 1 Z"
      fill={color}
      opacity="0.82"
    />
    <circle cx="-1" cy="-9" r="1.2" fill="#4A1220" />
    <circle cx="2" cy="-11" r="1.1" fill="#4A1220" />
  </g>
);

const BotanicalBranch: React.FC<{
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
  color?: string;
}> = ({ x, y, scale = 1, rotate = 0, color = '#56623F' }) => (
  <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
    <path
      d="M 0 110 C 8 82, 18 55, 14 26 C 12 10, 6 0, 2 -12"
      fill="none"
      stroke={color}
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    {/* Secondary twigs & willow leaves */}
    <path
      d="M 11 78 C -4 72, -14 58, -16 44 M 14 52 C 26 42, 34 28, 36 14 M 11 32 C -2 24, -10 10, -10 -4"
      fill="none"
      stroke={color}
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    {[
      { lx: -16, ly: 44, r: -35, s: 1.0 },
      { lx: -10, ly: 58, r: -55, s: 0.9 },
      { lx: -1, ly: 69, r: -20, s: 0.85 },
      { lx: 35, ly: 14, r: 35, s: 1.05 },
      { lx: 28, ly: 29, r: 52, s: 0.95 },
      { lx: 22, ly: 43, r: 28, s: 0.85 },
      { lx: -10, ly: -4, r: -22, s: 1.0 },
      { lx: -4, ly: 12, r: -48, s: 0.88 },
      { lx: 2, ly: -12, r: 8, s: 0.92 },
      { lx: 18, ly: 4, r: 24, s: 0.82 },
    ].map((leaf, idx) => (
      <path
        key={idx}
        transform={`translate(${leaf.lx}, ${leaf.ly}) rotate(${leaf.r}) scale(${leaf.s})`}
        d="M 0 0 C -4 -9, -4 -20, 0 -27 C 4 -20, 4 -9, 0 0 Z"
        fill={color}
        opacity={idx % 2 === 0 ? 0.92 : 0.76}
      />
    ))}
  </g>
);

const SakuraCluster: React.FC<{ x: number; y: number; scale?: number; color?: string }> = ({
  x,
  y,
  scale = 1,
  color = '#EFECE3',
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    {[0, 72, 144, 216, 288].map((deg) => (
      <path
        key={deg}
        transform={`rotate(${deg})`}
        d="M 0 -2 C -4 -7, -5 -13, -1.2 -15.5 L 0 -13.2 L 1.2 -15.5 C 5 -13, 4 -7, 0 -2 Z"
        fill={color}
        opacity="0.93"
      />
    ))}
    <circle cx="0" cy="0" r="2.3" fill="#11141E" />
    <circle cx="0" cy="0" r="1.1" fill={color} />
  </g>
);

export const Garment: React.FC<GarmentProps> = ({
  product,
  side,
  className = '',
  showHanger = true,
  showShadow = true,
  lightIntensity = 1,
}) => {
  const uid = useId().replace(/:/g, '');
  const [imgFailed, setImgFailed] = useState(false);

  const imagePath = side === 'front' ? product.images.front : product.images.back;
  const isWardrobeTexture = Boolean(imagePath && imagePath.startsWith('/wardrobe-textures/'));
  const hasRealImage = Boolean(
    imagePath && (AVAILABLE_SOURCE_ASSETS.has(imagePath) || isWardrobeTexture) && !imgFailed
  );

  if (hasRealImage) {
    return (
      <div className={`relative flex flex-col items-center select-none ${className}`}>
        <img
          src={imagePath}
          alt={`${product.name} — ${side} view`}
          draggable={false}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain drop-shadow-[0_22px_28px_rgba(0,0,0,0.24)]"
        />
      </div>
    );
  }

  // Color palette & silhouette geometry per product
  const clipId = `clip-${uid}`;
  const shadowAttr = showShadow ? 'url(#tt-garment-shadow)' : undefined;

  const getBodyFill = () => {
    switch (product.id) {
      case 'nocturne-wing-tee':
        return '#161619';
      case 'riviera-bowling-shirt':
        return '#521121';
      case 'verdant-stripe-shirt':
        return 'url(#tt-verdant-stripes)';
      case 'willow-botanical-shirt':
        return '#EAE4D4';
      case 'hanami-night-shirt':
        return '#11141E';
      case 'bloodline-tee':
        return '#191518';
      default:
        return '#1A1A1A';
    }
  };

  const renderTee = () => {
    const bodyFill = getBodyFill();
    const isBloodline = product.id === 'bloodline-tee';
    const fabricFilter = 'url(#tt-fabric-weave)';

    // Oversized boxy tee silhouette
    const outerSilhouettePath = `
      M 196 86
      L 124 102
      C 96 109, 68 134, 34 222
      L 106 254
      L 124 214
      L 120 510
      C 120 518, 126 523, 134 523
      L 366 523
      C 374 523, 380 518, 380 510
      L 376 214
      L 394 254
      L 466 222
      C 432 134, 404 109, 376 102
      L 304 86
      ${
        side === 'front'
          ? 'C 288 112, 268 122, 250 122 C 232 122, 212 112, 196 86 Z'
          : 'C 282 95, 265 98, 250 98 C 235 98, 218 95, 196 86 Z'
      }
    `;

    return (
      <g filter={shadowAttr}>
        {/* Back inner collar cavity visible on front view */}
        {side === 'front' && (
          <g>
            <path
              d="M 195 86 C 216 74, 284 74, 305 86 C 290 116, 268 126, 250 126 C 232 126, 210 116, 195 86 Z"
              fill="#0B0B0D"
            />
            <NeckLabel dark />
          </g>
        )}

        {/* Render Hanger behind front placket/collar */}
        {showHanger && <HangerGraphic side={side} />}

        <defs>
          <clipPath id={clipId}>
            <path d={outerSilhouettePath} />
          </clipPath>
        </defs>

        {/* Base Garment Fabric */}
        <g clipPath={`url(#${clipId})`}>
          <path d={outerSilhouettePath} fill={bodyFill} filter={fabricFilter} />

          {/* Ribbed Crew Collar */}
          {side === 'front' ? (
            <path
              d="M 193 85 C 212 114, 231 124, 250 124 C 269 124, 288 114, 307 85 L 314 91 C 292 125, 270 135, 250 135 C 230 135, 208 125, 186 91 Z"
              fill="#1E1D21"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="0.7"
            />
          ) : (
            <path
              d="M 193 84 C 216 95, 234 99, 250 99 C 266 99, 284 95, 307 84 L 312 93 C 288 106, 268 110, 250 110 C 232 110, 212 106, 188 93 Z"
              fill="#1E1D21"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="0.7"
            />
          )}

          {/* Custom Graphic Artwork per Tee */}
          {!isBloodline ? (
            side === 'front' ? (
              /* NOCTURNE WING TEE - FRONT: Sharp Gothic Chrome Wing Spread */
              <g transform="translate(250, 255)">
                <ellipse cx="0" cy="4" rx="116" ry="54" fill="rgba(205, 20, 38, 0.16)" filter="url(#tt-fold-blur)" />
                {/* Left Wing: layered razor gothic plumes */}
                <path
                  d="M -5 8 C -22 -14, -52 -38, -94 -46 C -112 -50, -128 -42, -138 -28 C -114 -31, -94 -24, -80 -12 C -106 -14, -124 -2, -134 14 C -108 6, -86 10, -68 18 C -92 22, -110 34, -118 48 C -94 36, -72 34, -54 38 C -72 46, -82 56, -86 68 C -62 52, -38 44, -18 38 C -11 35, -7 26, -5 18 Z"
                  fill="url(#tt-crimson-chrome)"
                  stroke="#FF8D98"
                  strokeWidth="0.6"
                />
                {/* Right Wing (mirrored) */}
                <path
                  d="M 5 8 C 22 -14, 52 -38, 94 -46 C 112 -50, 128 -42, 138 -28 C 114 -31, 94 -24, 80 -12 C 106 -14, 124 -2, 134 14 C 108 6, 86 10, 68 18 C 92 22, 110 34, 118 48 C 94 36, 72 34, 54 38 C 72 46, 82 56, 86 68 C 62 52, 38 44, 18 38 C 11 35, 7 26, 5 18 Z"
                  fill="url(#tt-crimson-chrome)"
                  stroke="#FF8D98"
                  strokeWidth="0.6"
                />
                {/* Center Gothic Spine Crest */}
                <path
                  d="M 0 -66 L 7 -24 L 22 -16 L 8 2 L 14 48 L 0 104 L -14 48 L -8 2 L -22 -16 L -7 -24 Z"
                  fill="url(#tt-crimson-chrome)"
                  stroke="#FFB2B9"
                  strokeWidth="0.7"
                />
                {/* Fine metallic highlight veins */}
                <path
                  d="M -18 -2 C -46 -22, -80 -28, -114 -24 M -18 14 C -48 6, -82 12, -108 22 M -14 26 C -40 24, -64 32, -84 44 M 18 -2 C 46 -22, 80 -28, 114 -24 M 18 14 C 48 6, 82 12, 108 22 M 14 26 C 40 24, 64 32, 84 44"
                  fill="none"
                  stroke="#FFA7B0"
                  strokeWidth="0.85"
                  opacity="0.72"
                />
              </g>
            ) : (
              /* NOCTURNE WING TEE - BACK: Scaled Crimson Crest & Dorsal Emblem */
              <g transform="translate(250, 200) scale(0.56)">
                <path
                  d="M -6 8 C -20 -8, -48 -24, -76 -28 C -94 -30, -108 -22, -118 -14 C -94 -14, -76 -6, -64 4 C -84 6, -100 16, -106 26 C -84 20, -64 20, -48 26 C -32 32, -18 24, -6 16 Z"
                  fill="url(#tt-crimson-chrome)"
                />
                <path
                  d="M 6 8 C 20 -8, 48 -24, 76 -28 C 94 -30, 108 -22, 118 -14 C 94 -14, 76 -6, 64 4 C 84 6, 100 16, 106 26 C 84 20, 64 20, 48 26 C 32 32, 18 24, 6 16 Z"
                  fill="url(#tt-crimson-chrome)"
                />
                <path
                  d="M 0 -52 L 9 -10 L 0 110 L -9 -10 Z"
                  fill="url(#tt-crimson-chrome)"
                />
              </g>
            )
          ) : side === 'front' ? (
            /* BLOODLINE TEE - FRONT: Arterial Crimson Vein & Thorn Graphic */
            <g transform="translate(250, 275)">
              <path
                d="M 0 -105 C -4 -68, -2 -32, 0 0 C 3 42, -2 88, 0 138"
                fill="none"
                stroke="url(#tt-arterial-red)"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              {/* Branching thoracic veins & barbs */}
              <path
                d="M 0 -62 C -24 -76, -54 -96, -86 -88 C -106 -83, -118 -64, -124 -44
                   M -54 -84 C -62 -64, -78 -54, -98 -50
                   M 0 -62 C 24 -76, 54 -96, 86 -88 C 106 -83, 118 -64, 124 -44
                   M 54 -84 C 62 -64, 78 -54, 98 -50
                   M 0 -20 C -34 -28, -76 -22, -108 6 C -118 16, -122 30, -118 48
                   M 0 -20 C 34 -28, 76 -22, 108 6 C 118 16, 122 30, 118 48
                   M 0 28 C -28 24, -64 44, -84 78 C -92 92, -92 108, -82 122
                   M 0 28 C 28 24, 64 44, 84 78 C 92 92, 92 108, 82 122
                   M -46 -32 L -56 -48 M -78 -16 L -90 -30 M -62 34 L -76 22 M -44 74 L -58 72
                   M 46 -32 L 56 -48 M 78 -16 L 90 -30 M 62 34 L 76 22 M 44 74 L 58 72"
                fill="none"
                stroke="url(#tt-arterial-red)"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              {/* Fine secondary capillary thorns */}
              <path
                d="M -24 -70 L -32 -90 M 24 -70 L 32 -90 M -88 -50 L -102 -64 M 88 -50 L 102 -64 M 0 -42 L -14 -54 M 0 -42 L 14 -54"
                fill="none"
                stroke="#F25260"
                strokeWidth="1.2"
                opacity="0.82"
              />
            </g>
          ) : (
            /* BLOODLINE TEE - BACK: Vertical Crimson Thorn Spine */
            <g transform="translate(250, 290)">
              <path
                d="M 0 -150 C -3 -80, 4 -10, 0 55 C -3 110, 2 145, 0 178"
                fill="none"
                stroke="url(#tt-arterial-red)"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              {[-110, -75, -40, -5, 30, 65, 100].map((yy, i) => {
                const span = 52 - Math.abs(yy) * 0.22;
                return (
                  <path
                    key={i}
                    d={`M 0 ${yy} C -${span * 0.45} ${yy - 14}, -${span * 0.8} ${yy - 4}, -${span} ${yy + 12}
                        M 0 ${yy} C ${span * 0.45} ${yy - 14}, ${span * 0.8} ${yy - 4}, ${span} ${yy + 12}`}
                    fill="none"
                    stroke="url(#tt-arterial-red)"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          )}

          {/* Dropped shoulder & sleeve armhole seams + twin-needle bottom hem */}
          <path
            d="M 122 102 C 128 140, 127 180, 124 214 M 378 102 C 372 140, 373 180, 376 214"
            fill="none"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
            strokeDasharray="2.5 2"
          />
          <path
            d="M 120 510 L 380 510 M 120 514 L 380 514"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="0.7"
          />

          {/* Natural Drape Folds & Studio Volume */}
          <path d={outerSilhouettePath} fill="url(#tt-volume-shading)" />
          <path d={outerSilhouettePath} fill="url(#tt-top-studio-light)" />
          <g filter="url(#tt-fold-blur)">
            <path
              d="M 156 225 C 148 315, 152 425, 144 520 M 344 225 C 352 315, 348 425, 356 520"
              fill="none"
              stroke="rgba(0,0,0,0.4)"
              strokeWidth="12"
            />
            <path
              d="M 168 235 C 162 320, 164 420, 158 515 M 332 235 C 338 320, 336 420, 342 515"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="7"
            />
          </g>
        </g>

        {/* Crisp Silhouette Rim Edge */}
        <path
          d={outerSilhouettePath}
          fill="none"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="0.9"
        />
      </g>
    );
  };

  const renderCampShirt = () => {
    const bodyFill = getBodyFill();
    const isRiviera = product.id === 'riviera-bowling-shirt';
    const isWillow = product.id === 'willow-botanical-shirt';
    const isHanami = product.id === 'hanami-night-shirt';
    const fabricFilter = isWillow ? 'url(#tt-linen-slub)' : 'url(#tt-fabric-weave)';

    // Camp collar shirt silhouette
    const outerSilhouettePath = `
      M 200 84
      L 132 100
      C 102 108, 72 142, 42 224
      L 114 252
      L 132 214
      L 128 504
      C 128 514, 134 520, 144 520
      L 356 520
      C 366 520, 372 514, 372 504
      L 368 214
      L 386 252
      L 458 224
      C 428 142, 398 108, 368 100
      L 300 84
      ${
        side === 'front'
          ? 'L 250 162 Z'
          : 'C 280 91, 265 94, 250 94 C 235 94, 220 91, 200 84 Z'
      }
    `;

    const pipingColor = '#F1E8DA';
    const stitchColor = isWillow
      ? 'rgba(92, 102, 70, 0.55)'
      : isRiviera
      ? 'rgba(241, 232, 218, 0.45)'
      : 'rgba(235, 233, 226, 0.2)';

    return (
      <g filter={shadowAttr}>
        {/* Inner Neck Cavity on Front */}
        {side === 'front' && (
          <g>
            <path
              d="M 196 84 C 216 74, 284 74, 304 84 L 250 168 Z"
              fill={isWillow ? '#DCD5C2' : isRiviera ? '#2E0912' : '#090B11'}
            />
            <NeckLabel dark={!isWillow} />
          </g>
        )}

        {showHanger && <HangerGraphic side={side} />}

        <defs>
          <clipPath id={clipId}>
            <path d={outerSilhouettePath} />
          </clipPath>
        </defs>

        <g clipPath={`url(#${clipId})`}>
          <path d={outerSilhouettePath} fill={bodyFill} filter={fabricFilter} />

          {/* HANAMI NIGHT SHIRT ARTWORK */}
          {isHanami && (
            <g>
              {side === 'front' ? (
                <>
                  {/* Waxing Moon Disc on upper right chest */}
                  <circle cx="192" cy="196" r="21" fill="#EFECE3" opacity="0.92" />
                  <circle cx="201" cy="192" r="17" fill="#11141E" opacity="0.85" />
                  {/* Mt. Fuji Silhouette lower left/center */}
                  <path
                    d="M 122 520 L 210 404 L 236 404 L 318 520 Z"
                    fill="#EFECE3"
                    opacity="0.16"
                  />
                  <path
                    d="M 210 404 L 185 438 L 201 432 L 214 445 L 228 430 L 244 440 L 260 434 L 236 404 Z"
                    fill="#EFECE3"
                    opacity="0.9"
                  />
                  {/* Stylized mist clouds */}
                  <path
                    d="M 126 462 L 245 462 M 262 482 L 372 482 M 136 496 L 214 496"
                    stroke="#EFECE3"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    opacity="0.45"
                  />
                  {/* Cascading Sakura Branches */}
                  <path
                    d="M 374 220 C 344 238, 314 252, 286 244 C 266 238, 248 258, 224 274 M 330 242 C 318 268, 294 294, 272 308 M 126 304 C 156 318, 184 316, 208 338"
                    fill="none"
                    stroke="#757D91"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                  <SakuraCluster x={338} y={226} scale={1.1} />
                  <SakuraCluster x={294} y={248} scale={0.92} />
                  <SakuraCluster x={246} y={266} scale={1.05} />
                  <SakuraCluster x={286} y={296} scale={0.85} />
                  <SakuraCluster x={165} y={316} scale={1.0} />
                  <SakuraCluster x={198} y={338} scale={0.78} />
                  <SakuraCluster x={94} y={194} scale={0.85} />
                  <SakuraCluster x={412} y={198} scale={0.85} />
                  {/* Drifting petals */}
                  <ellipse cx="268" cy="356" rx="3" ry="1.6" transform="rotate(32 268 356)" fill="#EFECE3" opacity="0.7" />
                  <ellipse cx="316" cy="378" rx="3.4" ry="1.8" transform="rotate(-24 316 378)" fill="#EFECE3" opacity="0.65" />
                  <ellipse cx="164" cy="382" rx="2.8" ry="1.5" transform="rotate(42 164 382)" fill="#EFECE3" opacity="0.65" />
                </>
              ) : (
                <>
                  {/* Back full Mt Fuji & sweeping sakura bough */}
                  <path
                    d="M 124 520 L 238 378 L 266 378 L 378 520 Z"
                    fill="#EFECE3"
                    opacity="0.14"
                  />
                  <path
                    d="M 238 378 L 204 422 L 222 414 L 242 432 L 260 412 L 278 426 L 298 418 L 266 378 Z"
                    fill="#EFECE3"
                    opacity="0.88"
                  />
                  <path
                    d="M 134 210 C 194 236, 258 242, 314 278 C 338 294, 358 308, 372 324 M 224 236 C 248 206, 286 196, 326 184 M 280 258 C 254 282, 224 300, 194 310"
                    fill="none"
                    stroke="#757D91"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  <SakuraCluster x={176} y={224} scale={1.15} />
                  <SakuraCluster x={232} y={232} scale={1.0} />
                  <SakuraCluster x={294} y={196} scale={1.1} />
                  <SakuraCluster x={332} y={292} scale={0.95} />
                  <SakuraCluster x={228} y={296} scale={0.9} />
                  <SakuraCluster x={182} y={316} scale={0.78} />
                  <path
                    d="M 142 454 L 310 454 M 214 476 L 364 476"
                    stroke="#EFECE3"
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity="0.4"
                  />
                </>
              )}
            </g>
          )}

          {/* WILLOW BOTANICAL SHIRT ARTWORK */}
          {isWillow && (
            <g>
              {side === 'front' ? (
                <>
                  {/* Cascading botanical olive willow branch climbing from lower left/right */}
                  <BotanicalBranch x={165} y={392} scale={1.12} rotate={14} color="#586440" />
                  <BotanicalBranch x={312} y={180} scale={0.44} rotate={-16} color="#586440" />
                </>
              ) : (
                <BotanicalBranch x={190} y={142} scale={0.85} rotate={24} color="#586440" />
              )}
            </g>
          )}

          {/* RIVIERA BOWLING SHIRT ARTWORK & PIPING */}
          {isRiviera && (
            <g>
              {side === 'front' ? (
                <>
                  {/* Chest & sleeve lilies */}
                  <LilyMotif x={192} y={208} scale={1.18} color={pipingColor} rotate={-8} />
                  <LilyMotif x={79} y={214} scale={0.56} color={pipingColor} rotate={24} />
                  <LilyMotif x={421} y={214} scale={0.56} color={pipingColor} rotate={-24} />
                </>
              ) : (
                <>
                  {/* Back yoke contrast piping + centered lily medallion */}
                  <path
                    d="M 134 128 Q 250 142 366 128"
                    fill="none"
                    stroke={pipingColor}
                    strokeWidth="2.1"
                    opacity="0.9"
                  />
                  <LilyMotif x={250} y={214} scale={1.08} color={pipingColor} />
                </>
              )}
              {/* Sleeve cuff & bottom hem contrast piping */}
              <path
                d="M 42 214 L 114 244 M 458 214 L 386 244 M 128 508 L 372 508"
                fill="none"
                stroke={pipingColor}
                strokeWidth="2.2"
                opacity="0.92"
              />
            </g>
          )}

          {/* FRONT DETAILS: Camp Collar Lapels, Placket, Buttons, Left Chest Pocket */}
          {side === 'front' ? (
            <g>
              {/* Left Chest Patch Pocket */}
              <path
                d="M 284 196 L 344 196 L 344 258 C 344 263, 340 267, 334 267 L 294 267 C 288 267, 284 263, 284 258 Z"
                fill={bodyFill}
                stroke={isRiviera ? pipingColor : stitchColor}
                strokeWidth={isRiviera ? '1.9' : '1'}
              />
              {isRiviera ? (
                <>
                  <path d="M 284 202 L 344 202" stroke={pipingColor} strokeWidth="1.7" />
                  <text
                    x="314"
                    y="236"
                    textAnchor="middle"
                    fill={pipingColor}
                    fontSize="14.5"
                    fontStyle="italic"
                    style={{ fontFamily: 'Georgia, Times New Roman, serif', letterSpacing: '0.5px' }}
                  >
                    Riviera
                  </text>
                </>
              ) : (
                <path
                  d="M 285 202 L 343 202"
                  stroke={stitchColor}
                  strokeWidth="0.8"
                  strokeDasharray="2 1.8"
                />
              )}

              {/* Center Button Placket */}
              <path
                d="M 243 158 L 258 158 L 258 518 L 243 518 Z"
                fill="rgba(0,0,0,0.08)"
              />
              <line
                x1="250.5"
                y1="158"
                x2="250.5"
                y2="518"
                stroke={isRiviera ? pipingColor : stitchColor}
                strokeWidth={isRiviera ? '2' : '0.9'}
              />

              {/* Open Camp Collar / Notched Lapels */}
              <path
                d="M 199 84 L 166 130 L 194 137 L 180 156 L 249 162 L 210 88 Z"
                fill={isWillow ? '#F2ECE0' : bodyFill}
                stroke={isRiviera ? pipingColor : stitchColor}
                strokeWidth={isRiviera ? '2.1' : '0.9'}
                strokeLinejoin="round"
              />
              <path
                d="M 301 84 L 334 130 L 306 137 L 320 156 L 251 162 L 290 88 Z"
                fill={isWillow ? '#F2ECE0' : bodyFill}
                stroke={isRiviera ? pipingColor : stitchColor}
                strokeWidth={isRiviera ? '2.1' : '0.9'}
                strokeLinejoin="round"
              />

              {/* 4 Center Buttons */}
              {[194, 272, 350, 428].map((by) => (
                <PearlButton key={by} cx={250.5} cy={by} dark={isHanami || isWillow} />
              ))}
            </g>
          ) : (
            /* BACK DETAILS: Raised Back Camp Collar, Yoke Seam, Side Pleats */
            <g>
              <path
                d="M 198 84 C 216 93, 234 96, 250 96 C 266 96, 284 93, 302 84 L 306 104 C 282 114, 265 117, 250 117 C 235 117, 218 114, 194 104 Z"
                fill={isWillow ? '#EFEAE0' : bodyFill}
                stroke={isRiviera ? pipingColor : stitchColor}
                strokeWidth={isRiviera ? '2' : '0.9'}
              />
              {!isRiviera && (
                <path
                  d="M 134 130 Q 250 142 366 130"
                  fill="none"
                  stroke={stitchColor}
                  strokeWidth="0.9"
                  strokeDasharray="2.5 2"
                />
              )}
              <path
                d="M 178 134 L 175 184 M 322 134 L 325 184"
                stroke="rgba(0,0,0,0.22)"
                strokeWidth="2.5"
                opacity="0.35"
              />
            </g>
          )}

          {/* Sleeve & Armhole Topstitching */}
          <path
            d="M 133 101 C 138 145, 136 184, 132 214 M 367 101 C 362 145, 364 184, 368 214"
            fill="none"
            stroke={stitchColor}
            strokeWidth="0.9"
            strokeDasharray="2.5 2"
          />

          {/* Studio 3D Volume Shading & Soft Gravity Folds */}
          <path d={outerSilhouettePath} fill="url(#tt-volume-shading)" />
          <path d={outerSilhouettePath} fill="url(#tt-top-studio-light)" />
          <g filter="url(#tt-fold-blur)">
            <path
              d="M 164 235 C 158 320, 160 420, 155 512 M 336 235 C 342 320, 340 420, 345 512"
              fill="none"
              stroke={isWillow ? 'rgba(80,72,56,0.16)' : 'rgba(0,0,0,0.34)'}
              strokeWidth="11"
            />
          </g>
        </g>

        <path
          d={outerSilhouettePath}
          fill="none"
          stroke={isWillow ? 'rgba(20,20,16,0.18)' : 'rgba(255,255,255,0.1)'}
          strokeWidth="0.9"
        />
      </g>
    );
  };

  const renderLongShirt = () => {
    const stitchColor = 'rgba(235, 232, 222, 0.32)';
    const torsoPath = `
      M 200 78
      L 132 98
      L 130 215
      L 124 495
      C 124 512, 184 534, 250 534
      C 316 534, 376 512, 376 495
      L 370 215
      L 368 98
      L 300 78
      ${side === 'front' ? 'C 282 104, 266 112, 250 112 C 234 112, 218 104, 200 78 Z' : 'C 280 86, 264 89, 250 89 C 236 89, 220 86, 200 78 Z'}
    `;

    const leftSleevePath = `
      M 132 98
      C 102 108, 86 142, 72 222
      L 48 398
      L 42 428
      L 96 440
      L 106 408
      L 128 240
      Z
    `;

    const rightSleevePath = `
      M 368 98
      C 398 108, 414 142, 428 222
      L 452 398
      L 458 428
      L 404 440
      L 394 408
      L 372 240
      Z
    `;

    const fullPath = `${torsoPath} ${leftSleevePath} ${rightSleevePath}`;

    return (
      <g filter={shadowAttr}>
        {side === 'front' && (
          <g>
            <path d="M 198 78 C 216 68, 284 68, 302 78 L 250 116 Z" fill="#17321E" />
            <NeckLabel dark />
          </g>
        )}

        {showHanger && <HangerGraphic side={side} />}

        <defs>
          <clipPath id={`${clipId}-torso`}>
            <path d={torsoPath} />
          </clipPath>
          <clipPath id={`${clipId}-lsleeve`}>
            <path d={leftSleevePath} />
          </clipPath>
          <clipPath id={`${clipId}-rsleeve`}>
            <path d={rightSleevePath} />
          </clipPath>
        </defs>

        {/* Left & Right Long Sleeves with natural sleeve stripe angle */}
        <g clipPath={`url(#${clipId}-lsleeve)`}>
          <g transform="rotate(14 100 220)">
            <rect x="-40" y="20" width="260" height="480" fill="url(#tt-verdant-stripes)" filter="url(#tt-fabric-weave)" />
          </g>
          {/* Left Barrel Cuff */}
          <path
            d="M 46 398 L 106 410 L 96 440 L 42 428 Z"
            fill="url(#tt-verdant-stripes-yoke)"
            stroke={stitchColor}
            strokeWidth="0.9"
          />
          <PearlButton cx={65} cy={418} r={3.4} />
          <path d={leftSleevePath} fill="url(#tt-volume-shading)" />
        </g>

        <g clipPath={`url(#${clipId}-rsleeve)`}>
          <g transform="rotate(-14 400 220)">
            <rect x="280" y="20" width="260" height="480" fill="url(#tt-verdant-stripes)" filter="url(#tt-fabric-weave)" />
          </g>
          {/* Right Barrel Cuff */}
          <path
            d="M 394 410 L 454 398 L 458 428 L 404 440 Z"
            fill="url(#tt-verdant-stripes-yoke)"
            stroke={stitchColor}
            strokeWidth="0.9"
          />
          <PearlButton cx={435} cy={418} r={3.4} />
          <path d={rightSleevePath} fill="url(#tt-volume-shading)" />
        </g>

        {/* Main Torso */}
        <g clipPath={`url(#${clipId}-torso)`}>
          <path d={torsoPath} fill="url(#tt-verdant-stripes)" filter="url(#tt-fabric-weave)" />

          {side === 'front' ? (
            <g>
              {/* Chest Pocket (stripe-matched with subtle shadow) */}
              <path
                d="M 285 193 L 345 193 L 345 255 C 345 260, 341 264, 335 264 L 295 264 C 289 264, 285 260, 285 255 Z"
                fill="rgba(0,0,0,0.26)"
                filter="url(#tt-fold-blur)"
              />
              <path
                d="M 284 190 L 344 190 L 344 252 C 344 257, 340 261, 334 261 L 294 261 C 288 261, 284 257, 284 252 Z"
                fill="url(#tt-verdant-stripes)"
                stroke="rgba(255,255,255,0.34)"
                strokeWidth="1"
              />
              {/* French Button Placket */}
              <rect
                x="241"
                y="108"
                width="18"
                height="426"
                fill="url(#tt-verdant-stripes)"
                stroke="rgba(0,0,0,0.24)"
                strokeWidth="0.9"
              />
              {/* Subtle Collar Shadow underneath flaps */}
              <path
                d="M 199 82 L 250 116 L 210 138 L 186 108 Z M 301 82 L 250 116 L 290 138 L 314 108 Z"
                fill="rgba(0,0,0,0.42)"
                filter="url(#tt-fold-blur)"
              />
              {/* Classic Point Collar */}
              <path
                d="M 199 78 L 249 112 L 210 132 L 188 104 Z"
                fill="url(#tt-verdant-stripes)"
                stroke="rgba(255,255,255,0.42)"
                strokeWidth="1.1"
              />
              <path
                d="M 301 78 L 251 112 L 290 132 L 312 104 Z"
                fill="url(#tt-verdant-stripes)"
                stroke="rgba(255,255,255,0.42)"
                strokeWidth="1.1"
              />
              {[116, 184, 252, 320, 388, 456].map((by) => (
                <PearlButton key={by} cx={250} cy={by} r={4.0} />
              ))}
            </g>
          ) : (
            <g>
              {/* Back Split Collar Stand + Horizontal Striped Yoke */}
              <path
                d="M 132 98 L 368 98 L 370 134 L 130 134 Z"
                fill="url(#tt-verdant-stripes-yoke)"
                stroke="rgba(255,255,255,0.24)"
                strokeWidth="0.9"
              />
              <path
                d="M 198 76 C 216 86, 234 89, 250 89 C 266 89, 284 86, 302 76 L 306 102 C 282 110, 265 113, 250 113 C 235 113, 218 110, 194 102 Z"
                fill="url(#tt-verdant-stripes-yoke)"
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="0.9"
              />
              {/* Center Box Pleat & Locker Loop */}
              <rect x="242" y="128" width="16" height="9" rx="2" fill="#1B3923" stroke="rgba(255,255,255,0.22)" strokeWidth="0.6" />
              <path d="M 244 134 L 244 260 M 256 134 L 256 260" stroke="rgba(0,0,0,0.28)" strokeWidth="1.5" />
            </g>
          )}

          <path d={torsoPath} fill="url(#tt-volume-shading)" />
          <path d={torsoPath} fill="url(#tt-top-studio-light)" />
          <g filter="url(#tt-fold-blur)">
            <path
              d="M 164 210 C 158 310, 160 420, 155 512 M 336 210 C 342 310, 340 420, 345 512"
              fill="none"
              stroke="rgba(0,0,0,0.34)"
              strokeWidth="11"
            />
          </g>
        </g>

        <path
          d={fullPath}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="0.9"
        />
      </g>
    );
  };

  return (
    <div
      className={`relative select-none ${className}`}
      style={{
        filter: lightIntensity < 0.99 ? `brightness(${lightIntensity.toFixed(3)})` : undefined,
      }}
    >
      <svg
        viewBox="0 0 500 560"
        className="w-full h-full overflow-visible"
        role="img"
        aria-label={`${product.name} (${side} view)`}
      >
        {product.silhouette === 'tee' && renderTee()}
        {product.silhouette === 'camp-shirt' && renderCampShirt()}
        {product.silhouette === 'long-shirt' && renderLongShirt()}
      </svg>
    </div>
  );
};
