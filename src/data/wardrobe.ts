import { PRODUCTS, Product, GarmentSize, SIZES } from './products';

export type WardrobeCapsuleId = 'nocturne' | 'cote' | 'kyoto';

export type WardrobeItemType =
  | 'tee'
  | 'oversized-tee'
  | 'long-sleeve'
  | 'hoodie'
  | 'overshirt'
  | 'jacket'
  | 'cargo'
  | 'trousers'
  | 'shorts'
  | 'folded-tee'
  | 'cap'
  | 'tote';

export type WardrobeFilterCategory =
  | 'all'
  | 'tees'
  | 'hoodies'
  | 'outerwear'
  | 'bottoms'
  | 'accessories';

export type WardrobeHangerType = 'wood' | 'clip' | 'folded';
export type WardrobePlacement = 'upper-rail' | 'lower-rail' | 'plinth';

export type WardrobeMotifKey =
  | 'wing'
  | 'arterial'
  | 'chrome-hood'
  | 'monolith'
  | 'sigil'
  | 'obsidian-jacket'
  | 'black-overshirt'
  | 'distressed-ls'
  | 'obsidian-cargo'
  | 'crimson-shorts'
  | 'wide-trousers'
  | 'strap-cargo'
  | 'crimson-cap'
  | 'obsidian-tote'
  | 'wave'
  | 'sunfaded-stripe'
  | 'linen-overshirt'
  | 'coastal-crest'
  | 'sailor-stripe'
  | 'salt-wash'
  | 'dune-emblem'
  | 'azure-crest'
  | 'linen-trousers'
  | 'swim-short'
  | 'ecru-cargo'
  | 'sand-short'
  | 'sand-cap'
  | 'ecru-tote'
  | 'enso'
  | 'torii'
  | 'kanji'
  | 'noragi'
  | 'indigo-sashiko'
  | 'washi-seal'
  | 'sumi-crane'
  | 'calligraphy-ls'
  | 'hakama'
  | 'indigo-short'
  | 'cream-cargo'
  | 'sumi-trousers'
  | 'vermilion-cap'
  | 'indigo-tote';

export interface WardrobeItem {
  id: string;
  capsule: WardrobeCapsuleId;
  type: WardrobeItemType;
  category: WardrobeFilterCategory;
  placement: WardrobePlacement;
  name: string;
  price: number;
  sizes: GarmentSize[];
  colorway: string;
  frontTex: string;
  backTex: string;
  atlasTex: string;
  hanger: WardrobeHangerType;
  /** Spacing width along rail in Three.js world units */
  width: number;
  baseHex: string;
  accentHex: string;
  secondaryHex: string;
  motif?: WardrobeMotifKey;
  description: string;
  fabricDetails: string[];
  product: Product;
}

const CAPSULE_LABEL: Record<WardrobeCapsuleId, string> = {
  nocturne: 'CAPSULE 01 · NOCTURNE',
  cote: 'CAPSULE 02 · CÔTE',
  kyoto: 'CAPSULE 03 · KYOTO',
};

const WIDTH_BY_TYPE: Record<WardrobeItemType, number> = {
  tee: 1.32,
  'oversized-tee': 1.44,
  'long-sleeve': 1.5,
  hoodie: 1.62,
  overshirt: 1.56,
  jacket: 1.72,
  cargo: 1.08,
  trousers: 1.06,
  shorts: 1.12,
  'folded-tee': 0.96,
  cap: 0.72,
  tote: 0.86,
};

function categoryFromType(type: WardrobeItemType): WardrobeFilterCategory {
  if (type === 'tee' || type === 'oversized-tee' || type === 'long-sleeve' || type === 'folded-tee') {
    return 'tees';
  }
  if (type === 'hoodie') return 'hoodies';
  if (type === 'overshirt' || type === 'jacket') return 'outerwear';
  if (type === 'cargo' || type === 'trousers' || type === 'shorts') return 'bottoms';
  return 'accessories';
}

function placementFromHanger(hanger: WardrobeHangerType): WardrobePlacement {
  if (hanger === 'wood') return 'upper-rail';
  if (hanger === 'clip') return 'lower-rail';
  return 'plinth';
}

function silhouetteForProduct(type: WardrobeItemType): Product['silhouette'] {
  if (type === 'tee' || type === 'oversized-tee' || type === 'folded-tee') return 'tee';
  if (type === 'overshirt' || type === 'jacket') return 'camp-shirt';
  return 'long-shirt';
}

interface NewWardrobeSpec {
  id: string;
  sku: string;
  capsule: WardrobeCapsuleId;
  type: WardrobeItemType;
  hanger: WardrobeHangerType;
  name: string;
  price: number;
  colorway: string;
  baseHex: string;
  accentHex: string;
  secondaryHex: string;
  motif: WardrobeMotifKey;
  description: string;
  fabricDetails: string[];
  sizes?: GarmentSize[];
}

function buildProductFromSpec(spec: NewWardrobeSpec): Product {
  const darkBg = spec.capsule === 'nocturne' ? '#111013' : spec.capsule === 'cote' ? '#171C24' : '#101417';
  const isLightCote = spec.capsule === 'cote' && (spec.baseHex === '#E8E0D1' || spec.baseHex === '#ECE6DA' || spec.baseHex === '#DFD4BE');
  const frontTex = `/wardrobe-textures/${spec.id}-front.webp`;
  const backTex = `/wardrobe-textures/${spec.id}-back.webp`;

  return {
    id: spec.id,
    sku: spec.sku,
    name: spec.name,
    shortWordmark: spec.name.split(' ')[0].toUpperCase(),
    collection: CAPSULE_LABEL[spec.capsule],
    price: spec.price,
    silhouette: silhouetteForProduct(spec.type),
    isNewArrival: false,
    tagline: `${spec.colorway} architectural piece from ${CAPSULE_LABEL[spec.capsule]}.`,
    description: spec.description,
    fabricDetails: spec.fabricDetails,
    fitNotes: spec.type === 'trousers' || spec.type === 'cargo' || spec.type === 'shorts'
      ? 'Relaxed lower-body cut. Compare your waist and preferred rise with a garment you own before selecting a size.'
      : spec.type === 'cap' || spec.type === 'tote'
        ? 'Accessory sizing. Check the product details before selecting a size.'
        : spec.type === 'oversized-tee' || spec.type === 'hoodie'
          ? 'Oversized fit with room through the body. Choose your usual size for the intended silhouette.'
          : 'Relaxed studio fit. Compare the cut with a similar garment you own before selecting a size.',
    sizes: spec.sizes ?? SIZES,
    colorName: spec.colorway,
    swatchHex: spec.baseHex,
    theme: {
      background: isLightCote ? '#E7E2D8' : darkBg,
      vignette:
        'radial-gradient(ellipse 75% 70% at 40% 45%, rgba(255,255,255,0.08) 0%, rgba(12,12,16,0.75) 60%, rgba(6,6,8,0.96) 100%)',
      textPrimary: isLightCote ? '#141414' : '#F4F1EA',
      textMuted: isLightCote ? '#5A5852' : '#AAA69E',
      wordmarkColor: `${spec.accentHex}24`,
      accent: spec.accentHex,
      pillBg: 'rgba(20, 20, 24, 0.78)',
      pillText: '#F4F1EA',
      isDark: !isLightCote,
      pattern: 'grid',
    },
    images: {
      front: frontTex,
      back: backTex,
    },
  };
}

function createNewWardrobeItem(spec: NewWardrobeSpec): WardrobeItem {
  const product = buildProductFromSpec(spec);
  return {
    id: spec.id,
    capsule: spec.capsule,
    type: spec.type,
    category: categoryFromType(spec.type),
    placement: placementFromHanger(spec.hanger),
    name: spec.name,
    price: spec.price,
    sizes: spec.sizes ?? SIZES,
    colorway: spec.colorway,
    frontTex: `/wardrobe-textures/${spec.id}-front.webp`,
    backTex: `/wardrobe-textures/${spec.id}-back.webp`,
    atlasTex: `/wardrobe-atlases/${spec.id}-atlas.webp`,
    hanger: spec.hanger,
    width: WIDTH_BY_TYPE[spec.type],
    baseHex: spec.baseHex,
    accentHex: spec.accentHex,
    secondaryHex: spec.secondaryHex,
    motif: spec.motif,
    description: spec.description,
    fabricDetails: spec.fabricDetails,
    product,
  };
}

function adaptExistingProduct(
  productId: string,
  capsule: WardrobeCapsuleId,
  type: WardrobeItemType,
  secondaryHex: string,
  motif: WardrobeMotifKey
): WardrobeItem {
  const found = PRODUCTS.find((p) => p.id === productId);
  if (!found) {
    throw new Error(`Expected existing product "${productId}" in PRODUCTS`);
  }
  return {
    id: found.id,
    capsule,
    type,
    category: categoryFromType(type),
    placement: 'upper-rail',
    name: found.name,
    price: found.price,
    sizes: found.sizes,
    colorway: found.colorName,
    frontTex: `/wardrobe-textures/${found.id}-front.webp`,
    backTex: `/wardrobe-textures/${found.id}-back.webp`,
    atlasTex: `/wardrobe-atlases/${found.id}-atlas.webp`,
    hanger: 'wood',
    width: WIDTH_BY_TYPE[type],
    baseHex: found.swatchHex,
    accentHex: found.theme.accent,
    secondaryHex,
    motif,
    description: found.description,
    fabricDetails: found.fabricDetails,
    product: found,
  };
}

const NEW_WARDROBE_SPECS: NewWardrobeSpec[] = [
  // ======================== 01 NOCTURNE (obsidian / crimson) ========================
  {
    id: 'nocturne-arterial-tee',
    sku: 'TT-01-NAT',
    capsule: 'nocturne',
    type: 'tee',
    hanger: 'wood',
    name: 'Arterial Line Tee',
    price: 135,
    colorway: 'Obsidian / Scarlet Line',
    baseHex: '#151418',
    accentHex: '#DF2B3E',
    secondaryHex: '#69121B',
    motif: 'arterial',
    description: 'Boxy 305gsm organic jersey screen-printed with asymmetric scarlet arterial geometry.',
    fabricDetails: [
      '305gsm dense combed cotton jersey',
      'Discharged crimson vector chest & back print',
      'Double-needle blind-stitch cuffs',
    ],
  },
  {
    id: 'nocturne-crimson-hoodie',
    sku: 'TT-01-NCH',
    capsule: 'nocturne',
    type: 'hoodie',
    hanger: 'wood',
    name: 'Crimson Chrome Hoodie',
    price: 245,
    colorway: 'Nocturne Black / Chrome Red',
    baseHex: '#131216',
    accentHex: '#E0283B',
    secondaryHex: '#28252E',
    motif: 'chrome-hood',
    description: 'Double-layered hood with zero drawstrings, heavyweight 520gsm French terry, and crimson crest.',
    fabricDetails: [
      '520gsm loop-back brushed French terry',
      'Sculpted stand hood & kangaroo pocket',
      'Metallic-red puff print dorsal crest',
    ],
  },
  {
    id: 'nocturne-black-overshirt',
    sku: 'TT-01-NBO',
    capsule: 'nocturne',
    type: 'overshirt',
    hanger: 'wood',
    name: 'Obsidian Twill Overshirt',
    price: 265,
    colorway: 'Matte Black / Gunmetal',
    baseHex: '#17171B',
    accentHex: '#C72939',
    secondaryHex: '#35343C',
    motif: 'black-overshirt',
    description: 'Structured Japanese cavalry twill overshirt with concealed gunmetal snap placket and crimson bar-tacks.',
    fabricDetails: [
      '340gsm Japanese cavalry cotton twill',
      'Dual gusseted utility chest pockets',
      'Crimson tack reinforcement at stress seams',
    ],
  },
  {
    id: 'nocturne-distressed-ls',
    sku: 'TT-01-NDL',
    capsule: 'nocturne',
    type: 'long-sleeve',
    hanger: 'wood',
    name: 'Distressed Ash Long-Sleeve',
    price: 165,
    colorway: 'Washed Charcoal / Crimson',
    baseHex: '#221F24',
    accentHex: '#D93143',
    secondaryHex: '#433C46',
    motif: 'distressed-ls',
    description: 'Enzyme-stonewashed long-sleeve with distressed rib cuffs and gothic forearm calligraphy.',
    fabricDetails: [
      '290gsm stonewashed ring-spun jersey',
      'Hand-abraded collar & cuff binding',
      'Bilateral crimson sleeve print',
    ],
  },
  {
    id: 'nocturne-wing-jacket',
    sku: 'TT-01-NWJ',
    capsule: 'nocturne',
    type: 'jacket',
    hanger: 'wood',
    name: 'Wing-Print Work Jacket',
    price: 385,
    colorway: 'Obsidian Canvas / Chrome Red',
    baseHex: '#121215',
    accentHex: '#E53244',
    secondaryHex: '#3B1117',
    motif: 'obsidian-jacket',
    description: 'Cropped boxy workwear jacket in bonded cotton canvas with satin-quilted crimson interior and wing back.',
    fabricDetails: [
      '420gsm water-repellent waxed duck canvas',
      'Two-way Riri brushed gunmetal zipper',
      'Tonal metallic gothic wing back appliqué',
    ],
  },
  {
    id: 'nocturne-monolith-tee',
    sku: 'TT-01-NMT',
    capsule: 'nocturne',
    type: 'oversized-tee',
    hanger: 'wood',
    name: 'Monolith Boxy Tee',
    price: 125,
    colorway: 'Void Black / Slate Chrome',
    baseHex: '#141417',
    accentHex: '#B63442',
    secondaryHex: '#30313A',
    motif: 'monolith',
    description: 'Wide architectural silhouette with raised tonal monolith spine bar on rear yoke.',
    fabricDetails: [
      '315gsm heavyweight dry-hand jersey',
      'Dropped shoulder seam construction',
      'High-build matte monolith chest box',
    ],
  },
  {
    id: 'nocturne-sigil-tee',
    sku: 'TT-01-NST',
    capsule: 'nocturne',
    type: 'tee',
    hanger: 'wood',
    name: 'Sigil Archive Tee',
    price: 130,
    colorway: 'Charcoal Black / Crimson',
    baseHex: '#1A181D',
    accentHex: '#E12D3E',
    secondaryHex: '#615C66',
    motif: 'sigil',
    description: 'Fine crimson chest crest balanced with geometric coordinate typography across the shoulder blades.',
    fabricDetails: [
      '300gsm combed organic cotton',
      'Micro-flock crimson chest emblem',
      'Split stepped architectural hem',
    ],
  },
  // Lower Rail Bottoms
  {
    id: 'nocturne-black-cargo',
    sku: 'TT-01-NBC',
    capsule: 'nocturne',
    type: 'cargo',
    hanger: 'clip',
    name: 'Obsidian Multi-Pocket Cargo',
    price: 290,
    colorway: 'Pitch Black / Crimson Stitch',
    baseHex: '#141418',
    accentHex: '#CE293A',
    secondaryHex: '#2B2B33',
    motif: 'obsidian-cargo',
    description: 'Wide-cut technical ripstop trousers with articulated knee darts and 6 gusseted cargo pockets.',
    fabricDetails: [
      '280gsm grid nylon-cotton ripstop',
      'Articulated knee pleats & cinch hem cord',
      'Hidden internal drawcord waistband',
    ],
  },
  {
    id: 'nocturne-crimson-shorts',
    sku: 'TT-01-NCS',
    capsule: 'nocturne',
    type: 'shorts',
    hanger: 'clip',
    name: 'Crimson-Stitch Shorts',
    price: 165,
    colorway: 'Carbon Black / Scarlet Thread',
    baseHex: '#18161B',
    accentHex: '#DF2B3E',
    secondaryHex: '#501821',
    motif: 'crimson-shorts',
    description: 'Below-the-knee heavyweight sweatshorts framed by triple-needle scarlet contrast coverstitching.',
    fabricDetails: [
      '460gsm compact organic French terry',
      'Scarlet triple-needle seam outlines',
      'Brushed chrome aglets & deep welt pockets',
    ],
  },
  {
    id: 'nocturne-wide-trousers',
    sku: 'TT-01-NWT2',
    capsule: 'nocturne',
    type: 'trousers',
    hanger: 'clip',
    name: 'Wide Atelier Trousers',
    price: 280,
    colorway: 'Obsidian Wool Blend',
    baseHex: '#19191E',
    accentHex: '#9C2632',
    secondaryHex: '#35353F',
    motif: 'wide-trousers',
    description: 'Deep double-pleated fluid wool-gabardine trousers engineered for full architectural drape.',
    fabricDetails: [
      'Super 120s Italian wool gabardine',
      'Double front pleats & horn button tab',
      'Clean blind-stitched full-length puddle hem',
    ],
  },
  {
    id: 'nocturne-belted-cargo',
    sku: 'TT-01-NLB',
    capsule: 'nocturne',
    type: 'cargo',
    hanger: 'clip',
    name: 'Technical Strap Cargo',
    price: 310,
    colorway: 'Ash Black / Oxidized Silver',
    baseHex: '#1D1D22',
    accentHex: '#D43040',
    secondaryHex: '#6B6D78',
    motif: 'strap-cargo',
    description: 'Oversized parachute silhouette with integrated webbing belt and oxidized D-ring hardware.',
    fabricDetails: [
      'Peached cotton-nylon technical poplin',
      'Detachable webbing belt strap',
      'Reinforced matte pocket flaps',
    ],
  },
  // Plinth Folded + Accessories
  {
    id: 'nocturne-fold-wing',
    sku: 'TT-01-NF1',
    capsule: 'nocturne',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Wing Box Tee',
    price: 120,
    colorway: 'Obsidian / Crimson Chrome',
    baseHex: '#161519',
    accentHex: '#D62839',
    secondaryHex: '#48131A',
    motif: 'wing',
    description: 'Neatly pressed gallery edition of the signature Nocturne Wing Tee stored with cedar tissue.',
    fabricDetails: [
      '310gsm organic ring-spun cotton',
      'Metallic crimson wing chest print',
      'Unfolds to full garment geometry on inspection',
    ],
  },
  {
    id: 'nocturne-fold-arterial',
    sku: 'TT-01-NF2',
    capsule: 'nocturne',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Arterial Tee',
    price: 130,
    colorway: 'Carbon Black / Scarlet',
    baseHex: '#19161A',
    accentHex: '#E12B3D',
    secondaryHex: '#591620',
    motif: 'arterial',
    description: 'Stacked archive cut of the Arterial Line Tee prepared for studio pickup or dispatch.',
    fabricDetails: [
      '300gsm pigment-dyed cotton jersey',
      'Soft-hand discharge crimson graphics',
      'Unfolds to full tee silhouette on inspection',
    ],
  },
  {
    id: 'nocturne-fold-crest',
    sku: 'TT-01-NF3',
    capsule: 'nocturne',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Nocturne Crest Tee',
    price: 125,
    colorway: 'Matte Black / Ruby Seal',
    baseHex: '#141418',
    accentHex: '#C92C3B',
    secondaryHex: '#33313A',
    motif: 'sigil',
    description: 'Heavyweight studio blank folded to spotlight the embroidered Nocturne crest mark.',
    fabricDetails: [
      '305gsm organic compact cotton',
      'Direct ruby thread crest embroidery',
      'Unfolds to full tee silhouette on inspection',
    ],
  },
  {
    id: 'nocturne-crimson-cap',
    sku: 'TT-01-NCAP',
    capsule: 'nocturne',
    type: 'cap',
    hanger: 'folded',
    sizes: ['M'],
    name: 'Crimson Stitch Six-Panel Cap',
    price: 85,
    colorway: 'Obsidian Twill / Red Seam',
    baseHex: '#16151A',
    accentHex: '#DE2B3C',
    secondaryHex: '#34323C',
    motif: 'crimson-cap',
    description: 'Unstructured low-profile brushed bull denim cap with scarlet seam piping and brushed steel buckle.',
    fabricDetails: [
      '12oz brushed bull denim crown',
      'Contrast crimson front panel embroidery',
      'Machined chrome rear slider strap',
    ],
  },
  {
    id: 'nocturne-obsidian-tote',
    sku: 'TT-01-NTOTE',
    capsule: 'nocturne',
    type: 'tote',
    hanger: 'folded',
    sizes: ['L'],
    name: 'Obsidian Heavy Canvas Tote',
    price: 155,
    colorway: 'Pitch Black / Crimson Webbing',
    baseHex: '#141418',
    accentHex: '#D82A3B',
    secondaryHex: '#2C2A32',
    motif: 'obsidian-tote',
    description: 'Architectural 18oz organic duck canvas tote sized for 16" studio notebooks and vinyl sleeves.',
    fabricDetails: [
      '18oz double-filled organic duck canvas',
      'Reinforced gusset base & internal zip pocket',
      'Gothic crimson monogram stamp',
    ],
  },

  // ======================== 02 CÔTE (sand / ocean blue / off-white) ========================
  {
    id: 'cote-wave-tee',
    sku: 'TT-02-CWT',
    capsule: 'cote',
    type: 'tee',
    hanger: 'wood',
    name: 'Côte Wave-Line Tee',
    price: 125,
    colorway: 'Warm Sand / Ocean Line',
    baseHex: '#DDD3C2',
    accentHex: '#2D6187',
    secondaryHex: '#9EB7C9',
    motif: 'wave',
    description: 'Sun-warmed coastal cotton jersey traced with minimalist Aegean contour wave linework.',
    fabricDetails: [
      '275gsm combed Riviera cotton jersey',
      'Navy chain-stitched continuous horizon wave',
      'Relaxed dropped resort shoulder',
    ],
  },
  {
    id: 'cote-sunfaded-shirt',
    sku: 'TT-02-CSF',
    capsule: 'cote',
    type: 'overshirt',
    hanger: 'wood',
    name: 'Sun-Faded Stripe Shirt',
    price: 220,
    colorway: 'Washed Cobalt / Chalk',
    baseHex: '#CEDAE3',
    accentHex: '#255275',
    secondaryHex: '#F3EFE7',
    motif: 'sunfaded-stripe',
    description: 'Sun-bleached Oxford stripe overshirt with faded azure vertical weave and pearl buttons.',
    fabricDetails: [
      '170gsm brushed coastal Oxford cotton',
      'Salt-mist enzyme sun-fade treatment',
      'Camp collar & relaxed boxy hem',
    ],
  },
  {
    id: 'cote-linen-overshirt',
    sku: 'TT-02-CLO',
    capsule: 'cote',
    type: 'overshirt',
    hanger: 'wood',
    name: 'Sand Linen Overshirt',
    price: 250,
    colorway: 'Raw Flax / Slate Navy',
    baseHex: '#DED4C3',
    accentHex: '#355A74',
    secondaryHex: '#A99C85',
    motif: 'linen-overshirt',
    description: 'Heavyweight Belgian slub linen choreography jacket worn unbuttoned over resort tees.',
    fabricDetails: [
      '260gsm unbleached Belgian flax linen',
      'Twin mitered patch pockets',
      'Natural corozo nut closures',
    ],
  },
  {
    id: 'cote-crest-hoodie',
    sku: 'TT-02-CCH',
    capsule: 'cote',
    type: 'hoodie',
    hanger: 'wood',
    name: 'Coastal Crest Hoodie',
    price: 240,
    colorway: 'Ecru Cream / Ocean Blue',
    baseHex: '#E9E3D7',
    accentHex: '#26587D',
    secondaryHex: '#B8C8D4',
    motif: 'coastal-crest',
    description: 'Salt-washed off-white loopback hoodie embroidered with the Thread Theory Mediterranean crest.',
    fabricDetails: [
      '480gsm loopback sun-washed terry',
      'Dropped wide shoulder & double hood',
      'Ocean blue felt crest chest appliqué',
    ],
  },
  {
    id: 'cote-sailor-ls',
    sku: 'TT-02-CSL',
    capsule: 'cote',
    type: 'long-sleeve',
    hanger: 'wood',
    name: 'Sailor Breton Long-Sleeve',
    price: 170,
    colorway: 'Off-White / Deep Atlantic',
    baseHex: '#EEEAE1',
    accentHex: '#1D4463',
    secondaryHex: '#84A3BA',
    motif: 'sailor-stripe',
    description: 'Heavy knitted maritime striped marinière long-sleeve with boat neckline and cuff slits.',
    fabricDetails: [
      '310gsm heavy yarns-dyed Breton knit',
      'Traditional 21-stripe Riviera spacing',
      'Reinforced tonal shoulder gusset',
    ],
  },
  {
    id: 'cote-maritime-tee',
    sku: 'TT-02-CMT',
    capsule: 'cote',
    type: 'oversized-tee',
    hanger: 'wood',
    name: 'Oceanic Salt-Wash Tee',
    price: 130,
    colorway: 'Aegean Blue / Warm Chalk',
    baseHex: '#2B5373',
    accentHex: '#F0EAE0',
    secondaryHex: '#7DA2BE',
    motif: 'salt-wash',
    description: 'Pigment-dyed ocean blue oversized tee faded along collar and seams for a coastal patina.',
    fabricDetails: [
      '295gsm pigment-washed jersey',
      'Contrast chalk back typography',
      'Pre-shrunk relaxed resort fit',
    ],
  },
  {
    id: 'cote-dune-tee',
    sku: 'TT-02-CDT',
    capsule: 'cote',
    type: 'tee',
    hanger: 'wood',
    name: 'Dune Pocket Tee',
    price: 120,
    colorway: 'Alabaster Ivory / Sand',
    baseHex: '#EAE4D8',
    accentHex: '#3D627E',
    secondaryHex: '#B9AA92',
    motif: 'dune-emblem',
    description: 'Breathable ivory jersey finished with a single chest patch pocket and cobalt wave stitch.',
    fabricDetails: [
      '265gsm Supima airy cotton',
      'Single stitched resort pocket',
      'Woven azure seam tab at side hem',
    ],
  },
  {
    id: 'cote-riviera-tee',
    sku: 'TT-02-CRT',
    capsule: 'cote',
    type: 'tee',
    hanger: 'wood',
    name: 'Azure Horizon Tee',
    price: 135,
    colorway: 'Cerulean / Chalk White',
    baseHex: '#35688F',
    accentHex: '#F3EDE2',
    secondaryHex: '#A7C3D8',
    motif: 'azure-crest',
    description: 'Sun-faded cerulean tee featuring crisp ivory coastal crest graphics front and rear.',
    fabricDetails: [
      '280gsm organic slub cotton',
      'Soft water-based cream pigment print',
      'Classic ribbed bound collar',
    ],
  },
  // Lower Rail Bottoms
  {
    id: 'cote-linen-trousers',
    sku: 'TT-02-CLT',
    capsule: 'cote',
    type: 'trousers',
    hanger: 'clip',
    name: 'Raw Flax Linen Trousers',
    price: 265,
    colorway: 'Warm Sand Linen',
    baseHex: '#DFD5C3',
    accentHex: '#2F5E82',
    secondaryHex: '#A69A84',
    motif: 'linen-trousers',
    description: 'Easy wide-leg resort trousers with elastic-back drawstring comfort waist and single front pleat.',
    fabricDetails: [
      '225gsm breathable Italian flax linen',
      'Internal cotton rope drawcord',
      'Deep side slant pockets',
    ],
  },
  {
    id: 'cote-swim-short',
    sku: 'TT-02-CSS',
    capsule: 'cote',
    type: 'shorts',
    hanger: 'clip',
    name: 'Oceanic Swim-Short',
    price: 155,
    colorway: 'Atlantic Blue / Ivory Trim',
    baseHex: '#29577A',
    accentHex: '#F2ECE1',
    secondaryHex: '#6F9BBA',
    motif: 'swim-short',
    description: 'Quick-dry matte recycled peached nylon short tailored with ivory side piping and mesh brief.',
    fabricDetails: [
      '100% recycled peached nylon faille',
      'Laser-perforated drainage eyelets',
      'Ivory piping & zippered rear welt pocket',
    ],
  },
  {
    id: 'cote-ecru-cargo',
    sku: 'TT-02-CEC',
    capsule: 'cote',
    type: 'cargo',
    hanger: 'clip',
    name: 'Ecru Herringbone Cargo',
    price: 285,
    colorway: 'Chalk Ecru / Navy Stitch',
    baseHex: '#E5DFD3',
    accentHex: '#2C587A',
    secondaryHex: '#B3AA9B',
    motif: 'ecru-cargo',
    description: 'Soft-draped herringbone cotton utility trousers with clean concealed-snap bellow pockets.',
    fabricDetails: [
      '290gsm stonewashed HBT cotton',
      'Concealed bellow cargo pockets',
      'Adjustable ankle button tabs',
    ],
  },
  {
    id: 'cote-sand-shorts',
    sku: 'TT-02-CSH',
    capsule: 'cote',
    type: 'shorts',
    hanger: 'clip',
    name: 'Pleated Sand Walk Shorts',
    price: 175,
    colorway: 'Dune Twill / Brass',
    baseHex: '#D8CEBC',
    accentHex: '#465F73',
    secondaryHex: '#9E927D',
    motif: 'sand-short',
    description: 'Tailored above-knee pleated chino shorts engineered from enzyme-softened coastal twill.',
    fabricDetails: [
      '245gsm compact brushed cotton twill',
      'Double front pleats & watch pocket',
      'Smoked mother-of-pearl closure',
    ],
  },
  // Plinth Folded + Accessories
  {
    id: 'cote-fold-wave',
    sku: 'TT-02-CF1',
    capsule: 'cote',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Wave-Line Tee',
    price: 125,
    colorway: 'Sand / Ocean Line',
    baseHex: '#DDD4C3',
    accentHex: '#2B5E85',
    secondaryHex: '#B6AD9C',
    motif: 'wave',
    description: 'Folded presentation stack highlighting the continuous Aegean contour line embroidery.',
    fabricDetails: [
      '275gsm Riviera combed cotton',
      'Chain-stitch ocean linework',
      'Unfolds smoothly in inspection view',
    ],
  },
  {
    id: 'cote-fold-crest',
    sku: 'TT-02-CF2',
    capsule: 'cote',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Coastal Crest Tee',
    price: 130,
    colorway: 'Ocean Blue / Ecru',
    baseHex: '#2E5C7E',
    accentHex: '#EFE9DD',
    secondaryHex: '#6F98B6',
    motif: 'coastal-crest',
    description: 'Pigment-dyed Mediterranean blue tee folded neatly for gallery presentation.',
    fabricDetails: [
      '290gsm salt-washed jersey',
      'Ivory crest emblem at chest',
      'Unfolds to full garment in inspection view',
    ],
  },
  {
    id: 'cote-fold-azure',
    sku: 'TT-02-CF3',
    capsule: 'cote',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Riviera Stripe Tee',
    price: 120,
    colorway: 'Off-White / Cobalt',
    baseHex: '#ECE6DA',
    accentHex: '#234F71',
    secondaryHex: '#9EB3C4',
    motif: 'sailor-stripe',
    description: 'Stacked Breton stripe jersey tee finished cleanly at the neckband.',
    fabricDetails: [
      '280gsm organic striped jersey',
      'Bound maritime contrast neckline',
      'Unfolds to full garment in inspection view',
    ],
  },
  {
    id: 'cote-sand-cap',
    sku: 'TT-02-CCAP',
    capsule: 'cote',
    type: 'cap',
    hanger: 'folded',
    sizes: ['M'],
    name: 'Sand Crest Twill Cap',
    price: 80,
    colorway: 'Warm Sand / Navy Crest',
    baseHex: '#DBD0BD',
    accentHex: '#255275',
    secondaryHex: '#A89B86',
    motif: 'sand-cap',
    description: 'Sun-washed coastal chino twill 6-panel cap with embroidered ocean blue emblem.',
    fabricDetails: [
      'Sun-washed brushed organic chino',
      'Curved brim with contrast green undervisor',
      'Leather cinch strap with brass clasp',
    ],
  },
  {
    id: 'cote-ecru-tote',
    sku: 'TT-02-CTOTE',
    capsule: 'cote',
    type: 'tote',
    hanger: 'folded',
    sizes: ['L'],
    name: 'Ecru Coastal Carry Tote',
    price: 145,
    colorway: 'Natural Ecru / Ocean Blue',
    baseHex: '#EAE3D6',
    accentHex: '#245276',
    secondaryHex: '#9AB2C4',
    motif: 'ecru-tote',
    description: 'Heavyweight unbleached sailcloth resort tote with contrasting navy webbing straps.',
    fabricDetails: [
      '20oz natural unbleached sailcloth',
      'Cross-stitched navy shoulder straps',
      'Screen-printed Côte Atelier typographic mark',
    ],
  },

  // ======================== 03 KYOTO (ink black / vermilion / washi cream) ========================
  {
    id: 'kyoto-enso-tee',
    sku: 'TT-03-KET',
    capsule: 'kyoto',
    type: 'tee',
    hanger: 'wood',
    name: 'Enso Brushstroke Tee',
    price: 130,
    colorway: 'Sumi Ink / Vermilion Seal',
    baseHex: '#13161B',
    accentHex: '#D8432E',
    secondaryHex: '#EAE4D8',
    motif: 'enso',
    description: 'Heavy matte ink-black tee featuring a hand-brushed cream Enso circle stamped with a vermilion hanko seal.',
    fabricDetails: [
      '300gsm Japanese Wakayama circular knit',
      'Textured cream sumi brushwork print',
      'Vermilion embroidered hanko chop seal',
    ],
  },
  {
    id: 'kyoto-torii-tee',
    sku: 'TT-03-KTT',
    capsule: 'kyoto',
    type: 'oversized-tee',
    hanger: 'wood',
    name: 'Vermilion Torii Line Tee',
    price: 135,
    colorway: 'Washi Cream / Vermilion',
    baseHex: '#EAE4D6',
    accentHex: '#D63D28',
    secondaryHex: '#21242B',
    motif: 'torii',
    description: 'Architectural fine-line depiction of a Fushimi Torii colonnade across heavyweight unbleached jersey.',
    fabricDetails: [
      '305gsm unbleached organic slub cotton',
      'Crisp vermilion & charcoal silkscreen print',
      'Tubular zero-side-seam heritage body',
    ],
  },
  {
    id: 'kyoto-kanji-hoodie',
    sku: 'TT-03-KKH',
    capsule: 'kyoto',
    type: 'hoodie',
    hanger: 'wood',
    name: 'Kanji Back-Print Hoodie',
    price: 260,
    colorway: 'Ink Black / Vermilion / Washi',
    baseHex: '#121419',
    accentHex: '#DA412B',
    secondaryHex: '#E9E3D7',
    motif: 'kanji',
    description: 'Heavyweight Wakayama loopwheel hoodie with minimal chest seal and vertical Kyoto calligraphy column down the back.',
    fabricDetails: [
      '510gsm Wakayama loopwheel cotton fleece',
      'Oversized double-lined structured hood',
      'Full vertical back calligraphy discharge print',
    ],
  },
  {
    id: 'kyoto-noragi-jacket',
    sku: 'TT-03-KNJ',
    capsule: 'kyoto',
    type: 'jacket',
    hanger: 'wood',
    name: 'Indigo Noragi Wrap Jacket',
    price: 345,
    colorway: 'Deep Aizome Indigo / Sashiko',
    baseHex: '#182433',
    accentHex: '#D94932',
    secondaryHex: '#4E6B8A',
    motif: 'noragi',
    description: 'Contemporary collarless Noragi kimono jacket woven in natural aizome indigo with geometric sashiko placket trim.',
    fabricDetails: [
      '380gsm dobby loom indigo-dyed cotton',
      'Side tie-cord closure & dropped kimono sleeve',
      'Contrast vermilion interior locker cord',
    ],
  },
  {
    id: 'kyoto-indigo-overshirt',
    sku: 'TT-03-KIO',
    capsule: 'kyoto',
    type: 'overshirt',
    hanger: 'wood',
    name: 'Sashiko Indigo Overshirt',
    price: 265,
    colorway: 'Indigo Wash / Washi Thread',
    baseHex: '#1F2D3D',
    accentHex: '#EAE3D4',
    secondaryHex: '#D84730',
    motif: 'indigo-sashiko',
    description: 'Textured rice-weave indigo overshirt accented by hand-guided washi cream sashiko stitch rows.',
    fabricDetails: [
      '320gsm Kojima textured sashiko cloth',
      'Exposed white selvage internal placket',
      'Twin utility patch pockets',
    ],
  },
  {
    id: 'kyoto-washi-tee',
    sku: 'TT-03-KWT',
    capsule: 'kyoto',
    type: 'tee',
    hanger: 'wood',
    name: 'Washi Seal Heavy Tee',
    price: 125,
    colorway: 'Washi Cream / Vermilion Stamp',
    baseHex: '#ECE6D8',
    accentHex: '#D63D28',
    secondaryHex: '#202227',
    motif: 'washi-seal',
    description: 'Dry-touch organic cotton blended with traditional washi paper yarn in soft cream.',
    fabricDetails: [
      '75% organic cotton / 25% washi paper yarn',
      'Square vermilion atelier chop embroidery',
      'Naturally thermoregulating crisp handfeel',
    ],
  },
  {
    id: 'kyoto-crane-tee',
    sku: 'TT-03-KCT',
    capsule: 'kyoto',
    type: 'oversized-tee',
    hanger: 'wood',
    name: 'Sumi Crane Archive Tee',
    price: 140,
    colorway: 'Ink Charcoal / Cloud Ivory',
    baseHex: '#16191F',
    accentHex: '#EDE6D8',
    secondaryHex: '#D4422D',
    motif: 'sumi-crane',
    description: 'Sumi-ink washed oversized silhouette depicting twin origami crane linework in flight.',
    fabricDetails: [
      '310gsm sumi-charcoal pigment cotton',
      'Metallic silver-white & vermilion accents',
      'Extended dropped short sleeve',
    ],
  },
  {
    id: 'kyoto-zen-ls',
    sku: 'TT-03-KZL',
    capsule: 'kyoto',
    type: 'long-sleeve',
    hanger: 'wood',
    name: 'Calligraphy Spine Long-Sleeve',
    price: 175,
    colorway: 'Void Black / Vermilion / Cream',
    baseHex: '#14171D',
    accentHex: '#DB442E',
    secondaryHex: '#E5DEC9',
    motif: 'calligraphy-ls',
    description: 'Long-sleeve gallery knit featuring subtle forearm brushwork and vermilion spine lettering.',
    fabricDetails: [
      '290gsm dense Kyoto jersey',
      'High-recovery ribbed neck & wrists',
      'Back vertical print & sleeve chop seal',
    ],
  },
  // Lower Rail Bottoms
  {
    id: 'kyoto-hakama-trousers',
    sku: 'TT-03-KHT',
    capsule: 'kyoto',
    type: 'trousers',
    hanger: 'clip',
    name: 'Wide Hakama Pleat Trousers',
    price: 315,
    colorway: 'Sumi Ink Black',
    baseHex: '#13161B',
    accentHex: '#D9432E',
    secondaryHex: '#313742',
    motif: 'hakama',
    description: 'Architectural wide-silhouette trousers inspired by traditional hakama folding pleats in crisp gabardine.',
    fabricDetails: [
      'Japanese high-twist wool-poly gabardine',
      'Asymmetric wrap front with triple deep pleats',
      'Internal tie sash & ankle volume control',
    ],
  },
  {
    id: 'kyoto-indigo-shorts',
    sku: 'TT-03-KIS',
    capsule: 'kyoto',
    type: 'shorts',
    hanger: 'clip',
    name: 'Indigo Boro-Stitch Shorts',
    price: 170,
    colorway: 'Deep Indigo / Cream Thread',
    baseHex: '#1B2838',
    accentHex: '#ECE5D7',
    secondaryHex: '#D6422C',
    motif: 'indigo-short',
    description: 'Wide-cut indigo work shorts detailed with geometric sashiko repair stitches along the left thigh.',
    fabricDetails: [
      '300gsm enzyme-rinsed indigo herringbone',
      'Hand-guided sashiko grid motif',
      'Cotton Herringbone drawstring waist',
    ],
  },
  {
    id: 'kyoto-cream-cargo',
    sku: 'TT-03-KCC',
    capsule: 'kyoto',
    type: 'cargo',
    hanger: 'clip',
    name: 'Washi Cream Utility Cargo',
    price: 295,
    colorway: 'Washi Ivory / Ink Tape',
    baseHex: '#E6E0D2',
    accentHex: '#D53E29',
    secondaryHex: '#252931',
    motif: 'cream-cargo',
    description: 'Unbleached heavy cotton-linen cargo trousers punctuated with vermilion pocket bar-tacks.',
    fabricDetails: [
      '310gsm Japanese slub canvas',
      '6 utility pockets with concealed snaps',
      'Vermilion drawstring hem toggles',
    ],
  },
  {
    id: 'kyoto-sumi-trousers',
    sku: 'TT-03-KST',
    capsule: 'kyoto',
    type: 'trousers',
    hanger: 'clip',
    name: 'Sumi Dyed Cropped Trousers',
    price: 285,
    colorway: 'Charcoal Sumi / Indigo Cast',
    baseHex: '#1D2129',
    accentHex: '#E4DDD0',
    secondaryHex: '#D2422E',
    motif: 'sumi-trousers',
    description: 'Relaxed tapered architectural trousers dyed in mineral charcoal ink with clean cropped cuff.',
    fabricDetails: [
      'Natural sumi pigment-dyed cotton cavalry twill',
      'Relaxed top block tapering cleanly to ankle',
      'Concealed rear welt pockets',
    ],
  },
  // Plinth Folded + Accessories
  {
    id: 'kyoto-fold-enso',
    sku: 'TT-03-KF1',
    capsule: 'kyoto',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Enso Brush Tee',
    price: 130,
    colorway: 'Ink Black / Vermilion',
    baseHex: '#14171C',
    accentHex: '#D9432E',
    secondaryHex: '#E9E2D4',
    motif: 'enso',
    description: 'Gallery-folded sumi ink jersey tee centered cleanly on the circular Enso brush emblem.',
    fabricDetails: [
      '300gsm Wakayama loop knit',
      'Cream sumi print + vermilion seal',
      'Unfolds smoothly into full tee on inspection',
    ],
  },
  {
    id: 'kyoto-fold-torii',
    sku: 'TT-03-KF2',
    capsule: 'kyoto',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Torii Line Tee',
    price: 135,
    colorway: 'Washi Cream / Vermilion',
    baseHex: '#EBE5D7',
    accentHex: '#D83D27',
    secondaryHex: '#252930',
    motif: 'torii',
    description: 'Folded unbleached cream stack revealing the architectural vermilion Torii chest geometry.',
    fabricDetails: [
      '305gsm tubular slub jersey',
      'Vermilion technical line print',
      'Unfolds smoothly into full tee on inspection',
    ],
  },
  {
    id: 'kyoto-fold-washi',
    sku: 'TT-03-KF3',
    capsule: 'kyoto',
    type: 'folded-tee',
    hanger: 'folded',
    name: 'Folded Kyoto Archive Tee',
    price: 125,
    colorway: 'Deep Forest / Washi',
    baseHex: '#1D3326',
    accentHex: '#EAE3D3',
    secondaryHex: '#D5452F',
    motif: 'washi-seal',
    description: 'Folded seasonal tee pairing forest Kyoto poplin tone with crisp vermilion stamp.',
    fabricDetails: [
      '295gsm washed cotton-washi knit',
      'Embroidered seal badge',
      'Unfolds smoothly into full tee on inspection',
    ],
  },
  {
    id: 'kyoto-vermilion-cap',
    sku: 'TT-03-KCAP',
    capsule: 'kyoto',
    type: 'cap',
    hanger: 'folded',
    sizes: ['M'],
    name: 'Vermilion Seal Twill Cap',
    price: 88,
    colorway: 'Sumi Ink / Vermilion Seal',
    baseHex: '#161920',
    accentHex: '#DC412B',
    secondaryHex: '#E8E2D5',
    motif: 'vermilion-cap',
    description: 'Japanese sashiko-brim 6-panel cap stamped with a raised vermilion Thread Theory chop seal.',
    fabricDetails: [
      'Brushed Kojima cotton crown & indigo brim',
      'Raised vermilion square seal embroidery',
      'Matte gunmetal clasp adjustment',
    ],
  },
  {
    id: 'kyoto-indigo-tote',
    sku: 'TT-03-KTOTE',
    capsule: 'kyoto',
    type: 'tote',
    hanger: 'folded',
    sizes: ['L'],
    name: 'Indigo Market Utility Tote',
    price: 155,
    colorway: 'Aizome Indigo / Vermilion',
    baseHex: '#1B2939',
    accentHex: '#E8E2D5',
    secondaryHex: '#D9432E',
    motif: 'indigo-tote',
    description: 'Structured indigo canvas utility carrier stitched with cream sashiko accents and deep exterior tool slot.',
    fabricDetails: [
      '20oz natural aizome indigo canvas',
      'Double stitched cream carry handles',
      'Vermilion woven chop label',
    ],
  },
];

// Combine existing 6 hero PRODUCTS with the 50 expanded Kyoto / Côte / Nocturne capsule items
const HERO_ITEMS: WardrobeItem[] = [
  adaptExistingProduct('nocturne-wing-tee', 'nocturne', 'tee', '#3B1117', 'wing'),
  adaptExistingProduct('bloodline-tee', 'nocturne', 'oversized-tee', '#4B121B', 'arterial'),
  adaptExistingProduct('riviera-bowling-shirt', 'cote', 'overshirt', '#EFE5D6', 'coastal-crest'),
  adaptExistingProduct('willow-botanical-shirt', 'cote', 'overshirt', '#56623F', 'dune-emblem'),
  adaptExistingProduct('verdant-stripe-shirt', 'kyoto', 'overshirt', '#E9E4D6', 'indigo-sashiko'),
  adaptExistingProduct('hanami-night-shirt', 'kyoto', 'overshirt', '#E8E6DF', 'sumi-crane'),
];

const NEW_ITEMS: WardrobeItem[] = NEW_WARDROBE_SPECS.map(createNewWardrobeItem);

export const WARDROBE_ITEMS: WardrobeItem[] = [...HERO_ITEMS, ...NEW_ITEMS];

export const WARDROBE_PRODUCTS: Product[] = WARDROBE_ITEMS.map((item) => item.product);

export function getWardrobeItemsByCapsule(capsule: WardrobeCapsuleId): WardrobeItem[] {
  return WARDROBE_ITEMS.filter((item) => item.capsule === capsule);
}

export function getWardrobeItemsForRail(
  capsule: WardrobeCapsuleId,
  placement: WardrobePlacement
): WardrobeItem[] {
  return WARDROBE_ITEMS.filter(
    (item) => item.capsule === capsule && item.placement === placement
  );
}
