export type GarmentSilhouette = 'tee' | 'camp-shirt' | 'long-shirt';

export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL';

export interface ProductTheme {
  background: string;
  vignette: string;
  textPrimary: string;
  textMuted: string;
  wordmarkColor: string;
  accent: string;
  pillBg: string;
  pillText: string;
  isDark: boolean;
  pattern?: 'stripes' | 'grid' | 'none';
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  shortWordmark: string;
  collection: string;
  price: number;
  silhouette: GarmentSilhouette;
  isNewArrival: boolean;
  tagline: string;
  description: string;
  fabricDetails: string[];
  fitNotes: string;
  sizes: GarmentSize[];
  colorName: string;
  swatchHex: string;
  theme: ProductTheme;
  images: {
    front: string;
    back: string;
  };
}

export const SIZES: GarmentSize[] = ['XS', 'S', 'M', 'L', 'XL'];

export const SIZE_GUIDE_MEASUREMENTS: Array<{
  size: GarmentSize;
  chest: string;
  shoulder: string;
  length: string;
  sleeve: string;
}> = [
  { size: 'XS', chest: '54 cm / 21.3"', shoulder: '49 cm / 19.3"', length: '68 cm / 26.8"', sleeve: '23 cm / 9.1"' },
  { size: 'S', chest: '57 cm / 22.4"', shoulder: '51 cm / 20.1"', length: '70 cm / 27.6"', sleeve: '24 cm / 9.4"' },
  { size: 'M', chest: '60 cm / 23.6"', shoulder: '53 cm / 20.9"', length: '73 cm / 28.7"', sleeve: '25 cm / 9.8"' },
  { size: 'L', chest: '63 cm / 24.8"', shoulder: '55 cm / 21.7"', length: '75 cm / 29.5"', sleeve: '26 cm / 10.2"' },
  { size: 'XL', chest: '66 cm / 26.0"', shoulder: '57 cm / 22.4"', length: '78 cm / 30.7"', sleeve: '27 cm / 10.6"' },
];

export const SHOWROOM_DEFAULT_THEME = {
  background: '#EFEDE8',
  vignette: 'radial-gradient(ellipse 85% 75% at 50% 42%, rgba(255,255,255,0.45) 0%, rgba(214,210,201,0.38) 65%, rgba(182,177,167,0.52) 100%)',
  textPrimary: '#141414',
  textMuted: '#63615C',
};

/**
 * Collection Catalogue.
 * To swap any drawn SVG garment for studio PNG/WebP photography:
 * place `<id>-front.png` and `<id>-back.png` inside `public/source-assets/`
 * (or `source-assets/` and run `node scripts/prepare-assets.mjs`),
 * or update `images.front` / `images.back` directly.
 */
export const PRODUCTS: Product[] = [
  {
    id: 'nocturne-wing-tee',
    sku: 'TT-01-NWT',
    name: 'Nocturne Wing Tee',
    shortWordmark: 'NOCTURNE',
    collection: 'DROP 01 · NOCTURNE',
    price: 120,
    silhouette: 'tee',
    isNewArrival: true,
    tagline: 'Heavyweight obsidian jersey with crimson chrome gothic wings.',
    description:
      'Cut in an architectural boxy block from 310gsm organic ring-spun cotton. Features a dimensional metallic-crimson chrome gothic wing graphic across the chest paired with a scaled dorsal crest below the ribbed collar.',
    fabricDetails: [
      '100% organic combed cotton jersey · 310gsm',
      'High-density metallic red chrome plastisol chest wing print',
      'Scaled rear crest emblem beneath back neckline',
      '1.25" dense double-ribbed bound crew collar',
      'Dropped shoulders with twin-needle blind-stitch hems',
    ],
    fitNotes: 'Oversized boxy drape. Take your usual size for intended architectural drop.',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colorName: 'Obsidian / Crimson Chrome',
    swatchHex: '#151417',
    theme: {
      background: '#111013',
      vignette:
        'radial-gradient(ellipse 75% 72% at 38% 46%, rgba(160, 26, 40, 0.22) 0%, rgba(17, 16, 19, 0.65) 55%, rgba(5, 4, 6, 0.96) 100%)',
      textPrimary: '#F3EFEA',
      textMuted: '#ABA6A0',
      wordmarkColor: 'rgba(205, 38, 52, 0.14)',
      accent: '#D12636',
      pillBg: 'rgba(24, 22, 26, 0.78)',
      pillText: '#F3EFEA',
      isDark: true,
      pattern: 'grid',
    },
    images: {
      front: '/source-assets/nocturne-wing-tee-front.png',
      back: '/source-assets/nocturne-wing-tee-back.png',
    },
  },
  {
    id: 'riviera-bowling-shirt',
    sku: 'TT-02-RBS',
    name: 'Riviera Bowling Shirt',
    shortWordmark: 'RIVIERA',
    collection: 'CÔTE COLLECTION',
    price: 285,
    silhouette: 'camp-shirt',
    isNewArrival: true,
    tagline: 'Deep wine viscose camp-collar with cream piping and lily embroidery.',
    description:
      'Fluidly draped luxury bowling silhouette tailored from French-milled viscose crepe. Finished with hand-guided cream contrast piping along the open camp collar, placket, cuffs, and hem, accented by botanical lily chain-stitch embroidery and cursive Riviera pocket script.',
    fabricDetails: [
      '100% fluid viscose crepe · 140gsm breathable drape',
      'Tonal cream chain-stitch lily embroidery on chest & sleeves',
      'Custom script "Riviera" signature embroidered on left pocket',
      '1.5mm cream contrast piping throughout collar, placket & hem',
      'Genuine mother-of-pearl effect carved buttons',
    ],
    fitNotes: 'Relaxed boxy camp fit with slight side-seam vents for effortless movement.',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colorName: 'Bordeaux Wine / Ivory',
    swatchHex: '#4A1220',
    theme: {
      background: '#3F111D',
      vignette:
        'radial-gradient(ellipse 75% 70% at 38% 46%, rgba(118, 32, 54, 0.35) 0%, rgba(63, 17, 29, 0.6) 55%, rgba(28, 6, 12, 0.95) 100%)',
      textPrimary: '#F7F2EA',
      textMuted: '#D6C4C8',
      wordmarkColor: 'rgba(247, 242, 234, 0.085)',
      accent: '#EFE5D6',
      pillBg: 'rgba(30, 8, 14, 0.76)',
      pillText: '#F7F2EA',
      isDark: true,
      pattern: 'grid',
    },
    images: {
      front: '/source-assets/riviera-bowling-shirt-front.png',
      back: '/source-assets/riviera-bowling-shirt-back.png',
    },
  },
  {
    id: 'verdant-stripe-shirt',
    sku: 'TT-03-VSS',
    name: 'Verdant Stripe Shirt',
    shortWordmark: 'VERDANT',
    collection: 'SEASON 01 ESSENTIALS',
    price: 195,
    silhouette: 'long-shirt',
    isNewArrival: false,
    tagline: 'Yarn-dyed forest green and cream vertical-striped oversized poplin.',
    description:
      'Architectural long-sleeve shirting woven from high-twist Japanese cotton poplin in a bespoke forest green and raw cream stripe cadence. Features dropped shoulders, a mitered chest patch pocket, deep curved shirttail hem, and rear box-pleat locker loop.',
    fabricDetails: [
      '100% yarn-dyed Japanese cotton poplin · 155gsm',
      'Precision stripe-matched chest pocket & French placket',
      'Single-needle 20-SPI tailored seam construction',
      'Double-buttoned gauntlet barrel cuffs',
      'Rear split yoke with box pleat and woven locker loop',
    ],
    fitNotes: 'Generous elongated cut. Wear unbuttoned over jersey or buttoned to the collar.',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colorName: 'Forest Pine / Raw Cream',
    swatchHex: '#23492D',
    theme: {
      background: '#1E3C26',
      vignette:
        'radial-gradient(ellipse 75% 72% at 38% 46%, rgba(58, 114, 72, 0.32) 0%, rgba(30, 60, 38, 0.55) 58%, rgba(12, 27, 16, 0.94) 100%)',
      textPrimary: '#F2EFE6',
      textMuted: '#BFD1C2',
      wordmarkColor: 'rgba(242, 239, 230, 0.09)',
      accent: '#E9E4D6',
      pillBg: 'rgba(15, 32, 19, 0.78)',
      pillText: '#F2EFE6',
      isDark: true,
      pattern: 'stripes',
    },
    images: {
      front: '/source-assets/verdant-stripe-shirt-front.png',
      back: '/source-assets/verdant-stripe-shirt-back.png',
    },
  },
  {
    id: 'willow-botanical-shirt',
    sku: 'TT-04-WBS',
    name: 'Willow Botanical Shirt',
    shortWordmark: 'WILLOW',
    collection: 'ATELIER BOTANICA',
    price: 210,
    silhouette: 'camp-shirt',
    isNewArrival: true,
    tagline: 'Raw ivory washed linen camp shirt with olive botanical embroidery.',
    description:
      'Sun-washed Belgian flax linen tailored into an airy camp-collar silhouette. Adorned with organic olive-sage willow leaf embroidery climbing asymmetrically from the lower right hem and emerging cleanly from the chest patch pocket.',
    fabricDetails: [
      '100% Belgian slub-weave washed linen · 175gsm',
      'Multi-thread olive & moss botanical stem embroidery',
      'Subtle tonal topstitching tracing collar & cuff edges',
      'Carved smoked horn-effect natural buttons',
      'Asymmetric rear shoulder botanical motif',
    ],
    fitNotes: 'Relaxed resort proportion. Softens further with every wear.',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colorName: 'Warm Ivory / Olive Sage',
    swatchHex: '#E5DFCF',
    theme: {
      background: '#E8E4D8',
      vignette:
        'radial-gradient(ellipse 80% 75% at 40% 45%, rgba(255, 253, 247, 0.55) 0%, rgba(212, 206, 189, 0.42) 60%, rgba(164, 162, 144, 0.52) 100%)',
      textPrimary: '#191C15',
      textMuted: '#5D6352',
      wordmarkColor: 'rgba(78, 89, 58, 0.13)',
      accent: '#56623F',
      pillBg: 'rgba(255, 255, 255, 0.72)',
      pillText: '#191C15',
      isDark: false,
      pattern: 'none',
    },
    images: {
      front: '/source-assets/willow-botanical-shirt-front.png',
      back: '/source-assets/willow-botanical-shirt-back.png',
    },
  },
  {
    id: 'hanami-night-shirt',
    sku: 'TT-05-HNS',
    name: 'Hanami Night Shirt',
    shortWordmark: 'HANAMI',
    collection: 'KYOTO CAPSULE',
    price: 230,
    silhouette: 'camp-shirt',
    isNewArrival: false,
    tagline: 'Midnight silk-twill camp shirt with ivory sakura & Mt. Fuji artwork.',
    description:
      'Inspired by moonlit cherry blossom viewing in Kyoto. Cut from matte midnight-black silk-modal twill, screen-printed in crisp monochrome ivory featuring snow-capped Mt. Fuji, mist clouds, a waxing moon disc, and cascading sakura boughs front and back.',
    fabricDetails: [
      '65% mulberry silk / 35% Tencel modal twill · 130gsm',
      'Discharge-printed monochrome Mt. Fuji & sakura blossom artwork',
      'Full wrap-around back print continuation',
      'Camp collar with concealed top loop closure',
      'Smoked obsidian resin buttons with satin bevel',
    ],
    fitNotes: 'Fluid, slightly cropped boxy silhouette for effortless evening layering.',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colorName: 'Midnight Ink / Moon Ivory',
    swatchHex: '#101522',
    theme: {
      background: '#0D121F',
      vignette:
        'radial-gradient(ellipse 75% 70% at 38% 45%, rgba(44, 58, 92, 0.32) 0%, rgba(13, 18, 31, 0.68) 58%, rgba(4, 6, 12, 0.96) 100%)',
      textPrimary: '#F0EFEA',
      textMuted: '#9DA4B8',
      wordmarkColor: 'rgba(235, 236, 240, 0.085)',
      accent: '#E8E6DF',
      pillBg: 'rgba(14, 19, 32, 0.78)',
      pillText: '#F0EFEA',
      isDark: true,
      pattern: 'grid',
    },
    images: {
      front: '/source-assets/hanami-night-shirt-front.png',
      back: '/source-assets/hanami-night-shirt-back.png',
    },
  },
  {
    id: 'bloodline-tee',
    sku: 'TT-06-BLT',
    name: 'Bloodline Tee',
    shortWordmark: 'BLOODLINE',
    collection: 'DROP 01 · NOCTURNE',
    price: 130,
    silhouette: 'tee',
    isNewArrival: true,
    tagline: 'Washed charcoal-black heavy tee with crimson vein & thorn artwork.',
    description:
      'Garment-dyed carbon black jersey treated with an enzymatic wash for a matte vintage handfeel. Branched crimson thorn and arterial linework wraps symmetrically across the sternum and descends down the rear spine seam.',
    fabricDetails: [
      '100% heavy garment-dyed cotton jersey · 300gsm',
      'Soft-hand crimson discharge ink front & spinal back print',
      'Enzymatic carbon wash with subtle seam highs & lows',
      'Structured wide-ribbed neckband',
      'Split stepped hem with bar-tack reinforcement',
    ],
    fitNotes: 'Relaxed studio block with generous sleeve opening.',
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    colorName: 'Carbon Black / Arterial Red',
    swatchHex: '#181316',
    theme: {
      background: '#140C0F',
      vignette:
        'radial-gradient(ellipse 75% 70% at 38% 46%, rgba(175, 22, 38, 0.24) 0%, rgba(20, 12, 15, 0.65) 56%, rgba(6, 3, 4, 0.96) 100%)',
      textPrimary: '#F3EEEC',
      textMuted: '#B8A5A9',
      wordmarkColor: 'rgba(218, 34, 48, 0.13)',
      accent: '#DE2838',
      pillBg: 'rgba(26, 14, 18, 0.78)',
      pillText: '#F3EEEC',
      isDark: true,
      pattern: 'grid',
    },
    images: {
      front: '/source-assets/bloodline-tee-front.png',
      back: '/source-assets/bloodline-tee-back.png',
    },
  },
];
