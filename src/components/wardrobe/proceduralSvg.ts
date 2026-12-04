import type { WardrobeItem, WardrobeMotifKey } from '../../data/wardrobe';

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function renderMotifArt(
  motif: WardrobeMotifKey | undefined,
  accent: string,
  secondary: string,
  side: 'front' | 'back',
  isCompact = false
): string {
  const scale = isCompact ? 0.68 : 1;
  const cy = isCompact ? 275 : 265;
  const transform = `translate(256, ${cy}) scale(${scale})`;

  switch (motif) {
    case 'wing':
    case 'obsidian-jacket':
      return `
        <g transform="${transform}">
          <path d="M-8 10 C-36 -24,-84 -50,-138 -42 C-110 -22,-88 -4,-74 14 C-102 18,-122 38,-128 56 C-92 38,-60 38,-32 48 C-14 54,-8 34,-8 10 Z" fill="${accent}" opacity="0.92"/>
          <path d="M8 10 C36 -24,84 -50,138 -42 C110 -22,88 -4,74 14 C102 18,122 38,128 56 C92 38,60 38,32 48 C14 54,8 34,8 10 Z" fill="${accent}" opacity="0.92"/>
          <path d="M0 -74 L10 -18 L24 -8 L10 14 L14 82 L0 124 L-14 82 L-10 14 L-24 -8 L-10 -18 Z" fill="${accent}" stroke="#FFB0B8" stroke-width="1"/>
          <path d="M-24 -6 C-62 -28,-96 -30,-122 -24 M24 -6 C62 -28,96 -30,122 -24 M-22 24 C-60 20,-90 30,-112 44 M22 24 C60 20,90 30,112 44" stroke="#FFC4CA" stroke-width="1.4" fill="none" opacity="0.72"/>
        </g>`;

    case 'arterial':
      return `
        <g transform="${transform}">
          <path d="M0 -115 C-6 -64,4 -10,0 56 C-4 102,4 144,0 176" stroke="${accent}" stroke-width="5" fill="none" stroke-linecap="round"/>
          <path d="M0 -62 C-34 -88,-74 -102,-116 -74 M0 -62 C34 -88,74 -102,116 -74 M0 -10 C-44 -20,-84 4,-114 38 M0 -10 C44 -20,84 4,114 38 M0 46 C-34 52,-68 82,-86 122 M0 46 C34 52,68 82,86 122" stroke="${accent}" stroke-width="2.8" fill="none" stroke-linecap="round"/>
          <path d="M-48 -78 L-60 -98 M48 -78 L60 -98 M-78 8 L-94 -10 M78 8 L94 -10" stroke="#FF7B88" stroke-width="1.4" fill="none"/>
        </g>`;

    case 'chrome-hood':
    case 'sigil':
      return side === 'front'
        ? `
        <g transform="translate(310, 210)">
          <polygon points="0,-24 18,0 0,24 -18,0" fill="none" stroke="${accent}" stroke-width="2.4"/>
          <circle cx="0" cy="0" r="5" fill="${accent}"/>
          <line x1="-26" y1="0" x2="26" y2="0" stroke="${accent}" stroke-width="1.4" opacity="0.8"/>
        </g>`
        : `
        <g transform="${transform}">
          <polygon points="0,-92 64,0 0,92 -64,0" fill="none" stroke="${accent}" stroke-width="3.2"/>
          <polygon points="0,-60 40,0 0,60 -40,0" fill="none" stroke="${secondary}" stroke-width="1.8"/>
          <line x1="0" y1="-112" x2="0" y2="112" stroke="${accent}" stroke-width="2.4"/>
          <circle cx="0" cy="0" r="14" fill="${accent}" opacity="0.9"/>
        </g>`;

    case 'monolith':
      return `
        <g transform="${transform}">
          <rect x="-46" y="-82" width="92" height="164" fill="none" stroke="${accent}" stroke-width="3"/>
          <rect x="-20" y="-56" width="40" height="112" fill="${accent}" opacity="0.82"/>
          <text x="0" y="108" text-anchor="middle" fill="#EAE6DE" font-size="11" letter-spacing="5" font-family="monospace">THREAD THEORY</text>
        </g>`;

    case 'distressed-ls':
    case 'calligraphy-ls':
      return `
        <g transform="${transform}">
          ${
            side === 'back'
              ? `<rect x="-3" y="-120" width="6" height="240" fill="${accent}" opacity="0.85"/>
                 <text x="0" y="-134" text-anchor="middle" fill="${accent}" font-size="14" letter-spacing="6" font-family="monospace">${motif === 'calligraphy-ls' ? '京都書道' : 'NOCTURNE'}</text>`
              : `<rect x="-64" y="-68" width="42" height="4" fill="${accent}"/><rect x="-64" y="-56" width="26" height="2.5" fill="${secondary}"/>`
          }
          <path d="M-196 -42 L-168 -12 M-192 -18 L-164 12 M196 -42 L168 -12 M192 -18 L164 12" stroke="${accent}" stroke-width="3.2" stroke-linecap="round"/>
        </g>`;

    case 'wave':
      return `
        <g transform="${transform}">
          <path d="M-108 -18 C-70 -46,-34 -46,0 -18 C34 10,70 10,108 -18" fill="none" stroke="${accent}" stroke-width="3.6" stroke-linecap="round"/>
          <path d="M-108 10 C-70 -18,-34 -18,0 10 C34 38,70 38,108 10" fill="none" stroke="${secondary}" stroke-width="2.4" stroke-linecap="round"/>
          <path d="M-84 36 C-54 14,-24 14,0 36 C24 58,54 58,84 36" fill="none" stroke="${accent}" stroke-width="1.8" opacity="0.72" stroke-linecap="round"/>
          <text x="0" y="76" text-anchor="middle" fill="${accent}" font-size="10" letter-spacing="5" font-family="monospace">CÔTE D'AZUR</text>
        </g>`;

    case 'coastal-crest':
    case 'azure-crest':
    case 'dune-emblem':
      return side === 'front' && motif === 'coastal-crest'
        ? `
        <g transform="translate(310, 212)">
          <circle cx="0" cy="0" r="24" fill="none" stroke="${accent}" stroke-width="2.2"/>
          <path d="M-14 4 C-6 -8,6 -8,14 4 M-10 -6 L0 -16 L10 -6" fill="none" stroke="${accent}" stroke-width="2"/>
        </g>`
        : `
        <g transform="${transform}">
          <circle cx="0" cy="-12" r="56" fill="none" stroke="${accent}" stroke-width="2.6"/>
          <circle cx="0" cy="-12" r="46" fill="none" stroke="${secondary}" stroke-width="1.2" stroke-dasharray="4 4"/>
          <path d="M-34 -4 C-18 -24,0 -24,18 -4 C26 6,34 6,42 -4 M-28 14 L28 14" fill="none" stroke="${accent}" stroke-width="2.8" stroke-linecap="round"/>
          <text x="0" y="72" text-anchor="middle" fill="${accent}" font-size="12" letter-spacing="4" font-family="sans-serif" font-weight="700">ATELIER CÔTE</text>
        </g>`;

    case 'salt-wash':
      return `
        <g transform="${transform}">
          <circle cx="0" cy="-20" r="44" fill="none" stroke="${accent}" stroke-width="2.4" opacity="0.85"/>
          <text x="0" y="-14" text-anchor="middle" fill="${accent}" font-size="18" font-weight="700" letter-spacing="4" font-family="sans-serif">MER</text>
          <text x="0" y="54" text-anchor="middle" fill="${secondary}" font-size="10" letter-spacing="5" font-family="monospace">MEDITERRANÉE 02</text>
        </g>`;

    case 'sailor-stripe':
    case 'sunfaded-stripe': {
      const gap = motif === 'sailor-stripe' ? 24 : 18;
      const horizontal = motif === 'sailor-stripe';
      let lines = '';
      if (horizontal) {
        for (let y = 160; y <= 510; y += gap) {
          lines += `<rect x="76" y="${y}" width="360" height="6.5" fill="${accent}" opacity="0.82"/>`;
        }
      } else {
        for (let x = 110; x <= 402; x += gap) {
          lines += `<rect x="${x}" y="120" width="4" height="420" fill="${accent}" opacity="0.52"/>`;
        }
      }
      return lines;
    }

    case 'enso':
      return `
        <g transform="${transform}">
          <path d="M-14 -82 C46 -92,94 -46,92 10 C90 66,42 104,-14 96 C-66 88,-96 42,-88 -12 C-82 -48,-54 -72,-28 -78" fill="none" stroke="${secondary}" stroke-width="20" stroke-linecap="round" opacity="0.92"/>
          <path d="M-8 -76 C40 -82,82 -40,80 12" fill="none" stroke="${secondary}" stroke-width="7" stroke-linecap="round" opacity="0.55"/>
          <rect x="64" y="42" width="26" height="32" rx="3" fill="${accent}"/>
          <text x="77" y="63" text-anchor="middle" fill="#F8F3EC" font-size="14" font-family="serif" font-weight="700">禅</text>
        </g>`;

    case 'torii':
      return `
        <g transform="${transform}">
          <path d="M-104 -68 C-40 -56,40 -56,104 -68 L98 -48 C40 -38,-40 -38,-98 -48 Z" fill="${accent}"/>
          <rect x="-82" y="-22" width="164" height="12" fill="${accent}"/>
          <rect x="-56" y="-44" width="14" height="138" fill="${secondary}" stroke="${accent}" stroke-width="2"/>
          <rect x="42" y="-44" width="14" height="138" fill="${secondary}" stroke="${accent}" stroke-width="2"/>
          <line x1="-112" y1="108" x2="112" y2="108" stroke="${accent}" stroke-width="2" opacity="0.65"/>
        </g>`;

    case 'kanji':
      return side === 'front'
        ? `
        <g transform="translate(308, 212)">
          <rect x="-15" y="-19" width="30" height="38" rx="3" fill="${accent}"/>
          <text x="0" y="6" text-anchor="middle" fill="#F7F2EA" font-size="16" font-family="serif" font-weight="700">京</text>
        </g>`
        : `
        <g transform="${transform}">
          <rect x="-26" y="-114" width="52" height="224" fill="none" stroke="${accent}" stroke-width="2"/>
          <text x="0" y="-66" text-anchor="middle" fill="${secondary}" font-size="34" font-family="serif" font-weight="700">京</text>
          <text x="0" y="-12" text-anchor="middle" fill="${secondary}" font-size="34" font-family="serif" font-weight="700">都</text>
          <text x="0" y="42" text-anchor="middle" fill="${secondary}" font-size="34" font-family="serif" font-weight="700">線</text>
          <text x="0" y="96" text-anchor="middle" fill="${accent}" font-size="32" font-family="serif" font-weight="700">理</text>
        </g>`;

    case 'washi-seal':
      return `
        <g transform="${transform}">
          <rect x="-24" y="-32" width="48" height="64" rx="4" fill="none" stroke="${accent}" stroke-width="3"/>
          <rect x="-16" y="-24" width="32" height="48" fill="${accent}"/>
          <text x="0" y="8" text-anchor="middle" fill="#FAF6EE" font-size="22" font-family="serif" font-weight="700">和</text>
        </g>`;

    case 'sumi-crane':
      return `
        <g transform="${transform}">
          <path d="M-92 -10 L-24 -52 L-6 -14 L62 -68 L36 -6 L96 18 L18 28 L-12 72 L-28 24 Z" fill="none" stroke="${accent}" stroke-width="3" stroke-linejoin="round"/>
          <circle cx="-46" cy="-54" r="14" fill="${secondary}"/>
        </g>`;

    case 'indigo-sashiko':
      return `
        <g stroke="${accent}" stroke-width="1.6" stroke-dasharray="6 5" opacity="0.65" fill="none">
          <line x1="158" y1="180" x2="210" y2="180"/><line x1="158" y1="202" x2="210" y2="202"/>
          <line x1="302" y1="260" x2="356" y2="260"/><line x1="302" y1="282" x2="356" y2="282"/>
          <rect x="294" y="190" width="54" height="60" rx="4" stroke="${secondary}" stroke-dasharray="none" stroke-width="1.8"/>
        </g>`;

    default:
      return '';
  }
}

export function renderGarmentSvg(item: WardrobeItem, side: 'front' | 'back'): string {
  const base = item.baseHex;
  const dark = adjustHex(base, -24);
  const light = adjustHex(base, 20);
  const stitch = item.accentHex;
  const isLightBody = base.startsWith('#E') || base.startsWith('#D') || base.startsWith('#C');
  const seamStroke = isLightBody ? 'rgba(20,20,20,0.22)' : 'rgba(255,255,255,0.2)';

  let defs = `
    <defs>
      <linearGradient id="bodyShade" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${dark}" />
        <stop offset="22%" stop-color="${base}" />
        <stop offset="48%" stop-color="${light}" />
        <stop offset="78%" stop-color="${base}" />
        <stop offset="100%" stop-color="${dark}" />
      </linearGradient>
      <linearGradient id="topShadow" x1="50%" y1="0%" x2="50%" y2="100%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.12" />
        <stop offset="50%" stop-color="#000000" stop-opacity="0.02" />
        <stop offset="100%" stop-color="#000000" stop-opacity="0.22" />
      </linearGradient>
      <clipPath id="garmentClip">`;

  let bodyPath = '';
  let trimSvg = '';
  let motifSvg = '';

  if (item.type === 'tee' || item.type === 'oversized-tee') {
    const sleeveOut = item.type === 'oversized-tee' ? 42 : 60;
    const sleeveRight = 512 - sleeveOut;
    bodyPath = `M 192 98 C 218 118,294 118,320 98 L 382 114 L ${sleeveRight} 218 L 410 264 L 380 222 L 382 528 C 330 536,182 536,130 528 L 132 222 L 102 264 L ${sleeveOut} 218 L 130 114 Z`;
    trimSvg = `
      <path d="M 192 98 C 218 122,294 122,320 98 C 296 132,216 132,192 98 Z" fill="${dark}" stroke="${seamStroke}" stroke-width="1.4"/>
      <line x1="132" y1="516" x2="380" y2="516" stroke="${seamStroke}" stroke-dasharray="4 3" stroke-width="1.2"/>
    `;
    motifSvg = renderMotifArt(item.motif, item.accentHex, item.secondaryHex, side);
  } else if (item.type === 'long-sleeve') {
    bodyPath = `M 192 98 C 218 118,294 118,320 98 L 380 112 L 484 398 L 444 416 L 378 214 L 378 526 C 324 534,188 534,134 526 L 134 214 L 68 416 L 28 398 L 132 112 Z`;
    trimSvg = `
      <path d="M 192 98 C 218 122,294 122,320 98 C 296 132,216 132,192 98 Z" fill="${dark}" stroke="${seamStroke}" stroke-width="1.4"/>
      <rect x="28" y="388" width="44" height="20" rx="3" transform="rotate(22 50 398)" fill="${dark}" stroke="${seamStroke}" stroke-width="1.2"/>
      <rect x="440" y="388" width="44" height="20" rx="3" transform="rotate(-22 462 398)" fill="${dark}" stroke="${seamStroke}" stroke-width="1.2"/>
    `;
    motifSvg = renderMotifArt(item.motif, item.accentHex, item.secondaryHex, side);
  } else if (item.type === 'hoodie') {
    // Tall hood bump + long sleeves + kangaroo pocket
    bodyPath = `M 198 112 L 184 56 C 216 24,296 24,328 56 L 314 112 L 382 126 L 484 412 L 438 428 L 380 232 L 382 544 C 326 552,186 552,130 544 L 132 232 L 74 428 L 28 412 L 130 126 Z`;
    trimSvg = `
      <path d="M 196 112 C 210 74,234 54,256 54 C 278 54,302 74,316 112 C 288 134,224 134,196 112 Z" fill="${dark}" stroke="${seamStroke}" stroke-width="1.6"/>
      ${
        side === 'front'
          ? `<path d="M 176 410 L 336 410 L 354 494 C 292 502,220 502,158 494 Z" fill="${adjustHex(base, -12)}" stroke="${seamStroke}" stroke-width="1.5"/>
             <rect x="132" y="514" width="248" height="28" fill="${dark}" stroke="${seamStroke}" stroke-width="1.2"/>`
          : ''
      }
    `;
    motifSvg = renderMotifArt(item.motif, item.accentHex, item.secondaryHex, side);
  } else if (item.type === 'overshirt' || item.type === 'jacket') {
    const isJacket = item.type === 'jacket';
    const isNoragi = item.motif === 'noragi';
    bodyPath = isNoragi
      ? `M 192 92 L 256 174 L 320 92 L 392 114 L 478 364 L 420 388 L 380 228 L 384 522 L 128 522 L 132 228 L 92 388 L 34 364 L 120 114 Z`
      : `M 194 94 L 256 124 L 318 94 L 390 114 L 486 412 L 438 428 L 382 226 L 384 532 C 328 540,184 540,128 532 L 130 226 L 74 428 L 26 412 L 122 114 Z`;
    trimSvg =
      side === 'front'
        ? isNoragi
          ? `<path d="M 192 92 L 288 268 L 288 522 M 320 92 L 228 242" fill="none" stroke="${item.secondaryHex}" stroke-width="14"/>
             <path d="M 294 274 L 334 268" stroke="${stitch}" stroke-width="4" stroke-linecap="round"/>`
          : `<line x1="256" y1="124" x2="256" y2="536" stroke="${isJacket ? stitch : seamStroke}" stroke-width="${isJacket ? '3.5' : '2'}"/>
             <path d="M 194 94 L 256 126 L 210 156 L 176 116 Z M 318 94 L 256 126 L 302 156 L 336 116 Z" fill="${dark}" stroke="${seamStroke}" stroke-width="1.4"/>
             <rect x="156" y="206" width="66" height="72" rx="4" fill="${adjustHex(base, -10)}" stroke="${seamStroke}" stroke-width="1.4"/>
             <rect x="290" y="206" width="66" height="72" rx="4" fill="${adjustHex(base, -10)}" stroke="${seamStroke}" stroke-width="1.4"/>
             ${isJacket ? `<rect x="156" y="400" width="54" height="68" rx="4" fill="${dark}" stroke="${stitch}" stroke-width="1.2"/><rect x="302" y="400" width="54" height="68" rx="4" fill="${dark}" stroke="${stitch}" stroke-width="1.2"/>` : ''}`
        : `<line x1="130" y1="154" x2="382" y2="154" stroke="${seamStroke}" stroke-width="1.4"/>`;
    motifSvg = renderMotifArt(item.motif, item.accentHex, item.secondaryHex, side);
  } else if (item.type === 'cargo' || item.type === 'trousers') {
    const legSpread = item.type === 'trousers' ? 148 : 140;
    const midCrotchY = 236;
    bodyPath = `M 148 70 L 364 70 L ${364 + 34} 574 L ${256 + 18} 574 L 256 ${midCrotchY} L ${256 - 18} 574 L ${148 - 34} 574 Z`;
    const isHakama = item.motif === 'hakama';
    const isCargo = item.type === 'cargo';
    trimSvg = `
      <rect x="148" y="70" width="216" height="28" fill="${dark}" stroke="${seamStroke}" stroke-width="1.4"/>
      <line x1="256" y1="98" x2="256" y2="${midCrotchY}" stroke="${seamStroke}" stroke-width="1.6"/>
      ${[170, 215, 297, 342].map((bx) => `<rect x="${bx}" y="70" width="8" height="28" fill="${adjustHex(base, 14)}" stroke="${seamStroke}" stroke-width="1"/>`).join('')}
      ${
        isHakama
          ? `<line x1="194" y1="98" x2="178" y2="560" stroke="${stitch}" stroke-width="2" opacity="0.6"/>
             <line x1="318" y1="98" x2="334" y2="560" stroke="${stitch}" stroke-width="2" opacity="0.6"/>
             <line x1="226" y1="98" x2="220" y2="560" stroke="${seamStroke}" stroke-width="1.8"/>`
          : ''
      }
      ${
        isCargo
          ? `<rect x="122" y="260" width="52" height="98" rx="4" fill="${adjustHex(base, -12)}" stroke="${stitch}" stroke-width="1.5"/>
             <rect x="338" y="260" width="52" height="98" rx="4" fill="${adjustHex(base, -12)}" stroke="${stitch}" stroke-width="1.5"/>
             <line x1="122" y1="286" x2="174" y2="286" stroke="${stitch}" stroke-width="1.6"/>
             <line x1="338" y1="286" x2="390" y2="286" stroke="${stitch}" stroke-width="1.6"/>`
          : ''
      }
      ${
        item.motif === 'strap-cargo'
          ? `<rect x="144" y="80" width="224" height="10" fill="${stitch}" opacity="0.85"/><path d="M 332 90 L 348 190" stroke="${stitch}" stroke-width="7" stroke-linecap="round"/>`
          : ''
      }
    `;
    void legSpread;
  } else if (item.type === 'shorts') {
    bodyPath = `M 142 110 L 370 110 L 404 426 L 270 434 L 256 286 L 242 434 L 108 426 Z`;
    trimSvg = `
      <rect x="142" y="110" width="228" height="32" fill="${dark}" stroke="${seamStroke}" stroke-width="1.4"/>
      <line x1="256" y1="142" x2="256" y2="286" stroke="${seamStroke}" stroke-width="1.6"/>
      <path d="M 146 144 L 116 420 M 366 144 L 396 420 M 108 414 L 242 422 M 270 422 L 404 414" fill="none" stroke="${stitch}" stroke-width="2.4" opacity="0.82"/>
    `;
  } else if (item.type === 'folded-tee') {
    if (side === 'front') {
      // Top folded garment presentation
      bodyPath = `M 76 92 L 436 92 C 446 92,452 98,452 108 L 452 532 C 452 542,446 548,436 548 L 76 548 C 66 548,60 542,60 532 L 60 108 C 60 98,66 92,76 92 Z`;
      trimSvg = `
        <path d="M 188 92 C 218 134,294 134,324 92" fill="${dark}" stroke="${seamStroke}" stroke-width="2.2"/>
        <rect x="164" y="92" width="184" height="456" fill="none" stroke="${seamStroke}" stroke-dasharray="5 4" stroke-width="1.2"/>
        <rect x="228" y="110" width="56" height="16" rx="2" fill="${isLightBody ? '#18181A' : '#EFECE4'}"/>
        <text x="256" y="121" text-anchor="middle" font-size="7" font-family="monospace" fill="${isLightBody ? '#F4F1EA' : '#141414'}">THREAD</text>
      `;
      motifSvg = renderMotifArt(item.motif, item.accentHex, item.secondaryHex, 'front', true);
    } else {
      // Back side / unfolded preview inside modal
      bodyPath = `M 192 98 C 218 118,294 118,320 98 L 382 114 L 462 218 L 410 264 L 380 222 L 382 528 C 330 536,182 536,130 528 L 132 222 L 102 264 L 50 218 L 130 114 Z`;
      motifSvg = renderMotifArt(item.motif, item.accentHex, item.secondaryHex, 'back');
    }
  } else if (item.type === 'cap') {
    bodyPath = `M 104 328 C 104 196,176 132,256 132 C 336 132,408 196,408 328 L 434 398 C 344 432,168 432,78 398 Z`;
    trimSvg = `
      <ellipse cx="256" cy="134" rx="14" ry="8" fill="${stitch}"/>
      <path d="M 256 136 L 256 328 M 256 136 C 204 176,172 246,166 328 M 256 136 C 308 176,340 246,346 328" fill="none" stroke="${seamStroke}" stroke-width="1.8"/>
      <path d="M 78 398 C 168 352,344 352,434 398 C 344 438,168 438,78 398 Z" fill="${dark}" stroke="${stitch}" stroke-width="2"/>
      ${
        side === 'front'
          ? `<circle cx="256" cy="248" r="32" fill="none" stroke="${stitch}" stroke-width="3"/><text x="256" y="254" text-anchor="middle" fill="${stitch}" font-size="18" font-weight="700" font-family="sans-serif">TT</text>`
          : `<rect x="206" y="316" width="100" height="22" rx="11" fill="#0B0B0D"/><rect x="242" y="314" width="28" height="26" rx="4" fill="#CFCBC2"/>`
      }
    `;
  } else if (item.type === 'tote') {
    bodyPath = `M 122 214 L 390 214 L 408 518 C 408 532,398 542,384 542 L 128 542 C 114 542,104 532,104 518 Z`;
    trimSvg = `
      <path d="M 184 214 C 184 82,328 82,328 214" fill="none" stroke="${dark}" stroke-width="22" stroke-linecap="round"/>
      <path d="M 184 214 C 184 82,328 82,328 214" fill="none" stroke="${stitch}" stroke-width="2" stroke-dasharray="6 4"/>
      <rect x="196" y="310" width="120" height="128" rx="4" fill="${adjustHex(base, -10)}" stroke="${stitch}" stroke-width="2"/>
      <text x="256" y="376" text-anchor="middle" fill="${stitch}" font-size="18" letter-spacing="4" font-family="sans-serif" font-weight="700">TT®</text>
      <text x="256" y="398" text-anchor="middle" fill="${seamStroke}" font-size="9" letter-spacing="3" font-family="monospace">${item.capsule.toUpperCase()}</text>
    `;
  }

  defs += `<path d="${bodyPath}" /></clipPath></defs>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 640" width="512" height="640">
    ${defs}
    <g clip-path="url(#garmentClip)">
      <path d="${bodyPath}" fill="url(#bodyShade)" />
      ${motifSvg}
      ${trimSvg}
      <path d="${bodyPath}" fill="url(#topShadow)" />
    </g>
    <path d="${bodyPath}" fill="none" stroke="${seamStroke}" stroke-width="1.6" />
  </svg>`;
}

/**
 * Full-bleed 2K garment cloth & print atlas SVG (zero cutout holes, zero fake 2D pocket boxes)
 * designed to wrap directly onto volumetric 3D garment UVs with MeshPhysicalMaterial + PBR normal/roughness.
 */
export function renderClothPrintSvg(item: WardrobeItem, side: 'front' | 'back'): string {
  const base = item.baseHex;
  const dark = adjustHex(base, -14);
  const stitch = item.accentHex;
  const isLightBody =
    base.startsWith('#E') || base.startsWith('#D') || base.startsWith('#C');
  const seamStroke = isLightBody ? 'rgba(20,20,20,0.22)' : 'rgba(255,255,255,0.18)';

  // Extend stripes cleanly across full canvas so torso + sleeve UVs receive continuous weave patterns
  let patternOverlay = '';
  if (item.motif === 'sailor-stripe') {
    let lines = '';
    for (let y = 20; y <= 620; y += 22) {
      lines += `<rect x="0" y="${y}" width="512" height="6.5" fill="${stitch}" opacity="0.86"/>`;
    }
    patternOverlay = lines;
  } else if (item.motif === 'sunfaded-stripe') {
    let lines = '';
    for (let x = 16; x <= 496; x += 18) {
      lines += `<rect x="${x}" y="0" width="4" height="640" fill="${stitch}" opacity="0.54"/>`;
    }
    patternOverlay = lines;
  } else if (item.type === 'folded-tee') {
    patternOverlay = renderMotifArt(item.motif, item.accentHex, item.secondaryHex, 'front', true);
  } else if (item.type === 'cap') {
    patternOverlay =
      side === 'front'
        ? `<g transform="translate(256, 260)"><circle cx="0" cy="0" r="34" fill="none" stroke="${stitch}" stroke-width="3.2"/><text x="0" y="7" text-anchor="middle" fill="${stitch}" font-size="20" font-weight="700" font-family="sans-serif">TT</text></g>`
        : '';
  } else if (item.type === 'tote') {
    patternOverlay =
      `<g transform="translate(256, 340)"><rect x="-64" y="-68" width="128" height="136" rx="4" fill="${dark}" stroke="${stitch}" stroke-width="2"/><text x="0" y="-2" text-anchor="middle" fill="${stitch}" font-size="22" letter-spacing="4" font-family="sans-serif" font-weight="700">TT®</text><text x="0" y="22" text-anchor="middle" fill="${seamStroke}" font-size="10" letter-spacing="3" font-family="monospace">${item.capsule.toUpperCase()}</text></g>`;
  } else {
    patternOverlay = renderMotifArt(item.motif, item.accentHex, item.secondaryHex, side);
  }

  // Subtle heritage details on trousers/noragi/cargo without conflicting with 3D pockets/hardware
  let detailOverlay = '';
  if (item.motif === 'noragi' && side === 'front') {
    detailOverlay = `<path d="M 192 92 L 288 268 L 288 580 M 320 92 L 228 242" fill="none" stroke="${item.secondaryHex}" stroke-width="14"/><path d="M 294 274 L 334 268" stroke="${stitch}" stroke-width="4" stroke-linecap="round"/>`;
  } else if (item.motif === 'hakama') {
    detailOverlay = `<line x1="186" y1="100" x2="176" y2="590" stroke="${stitch}" stroke-width="2" opacity="0.65"/><line x1="326" y1="100" x2="336" y2="590" stroke="${stitch}" stroke-width="2" opacity="0.65"/>`;
  } else if (item.motif === 'strap-cargo') {
    detailOverlay = `<rect x="130" y="102" width="252" height="12" fill="${stitch}" opacity="0.88"/><path d="M 332 114 L 348 214" stroke="${stitch}" stroke-width="7" stroke-linecap="round"/>`;
  } else if (item.type === 'shorts') {
    detailOverlay = `<line x1="115" y1="536" x2="242" y2="536" stroke="${stitch}" stroke-width="3" opacity="0.78"/><line x1="270" y1="536" x2="396" y2="536" stroke="${stitch}" stroke-width="3" opacity="0.78"/>`;
  } else if (item.type === 'tee' || item.type === 'oversized-tee' || item.type === 'long-sleeve') {
    detailOverlay = `<line x1="120" y1="548" x2="392" y2="548" stroke="${seamStroke}" stroke-dasharray="5 4" stroke-width="1.3"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 640" width="512" height="640">
    <rect width="512" height="640" fill="${base}" />
    <rect width="512" height="640" fill="${dark}" opacity="0.06" />
    ${patternOverlay}
    ${detailOverlay}
  </svg>`;
}

export function proceduralSvgToDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
