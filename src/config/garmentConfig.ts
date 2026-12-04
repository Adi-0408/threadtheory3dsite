import type { WardrobeItem, WardrobeItemType } from '../data/wardrobe';

export type GarmentFabricKind = 'jersey' | 'twill' | 'linen' | 'denim';

export interface GarmentPhysicalDimensions {
  /** Core torso or waist width in meters */
  bodyWidthM: number;
  /** Total silhouette span including natural 8-15deg dropped sleeves in meters */
  totalSpanM: number;
  /** Real-world vertical length in meters (tee ~0.72, hoodie ~0.75, jacket ~0.78, trousers ~1.00, shorts ~0.50) */
  lengthM: number;
  /** Front-to-back garment volume thickness in meters (~0.036 - 0.048 for tops, ~0.068 for bottoms) */
  thicknessM: number;
  /** Outward sleeve hang angle from vertical torso side (8-15 degrees) */
  sleeveAngleDeg: number;
  /** Sleeve length in meters along sleeve axis */
  sleeveLengthM: number;
  /** Distance below hanger hook center (y=0) to highest shoulder rest point on hanger bar */
  shoulderDropFromHookM: number;
  /** Waistband width for bottoms or folded footprint for plinth accessories */
  secondaryWidthM: number;
}

export interface GarmentTypeConfig {
  type: WardrobeItemType;
  label: string;
  /** Preferred GLB base mesh path in public/models/garments/ */
  glbUrl: string;
  defaultFabric: GarmentFabricKind;
  dimensions: GarmentPhysicalDimensions;
  /** Minimum clear air gap between neighboring garments along rail (10-14cm) */
  minGapM: number;
  material: {
    sheen: number;
    sheenRoughness: number;
    roughness: number;
    normalScale: number;
  };
  motion: {
    hemFlutterAmpM: number;
    hemFlutterFreq: number;
    clothLagStrength: number;
  };
  features: {
    hasCollarRib?: boolean;
    hasCampCollar?: boolean;
    hasHood?: boolean;
    hasLapels?: boolean;
    buttonCount?: number;
    hasBreastPockets?: boolean;
    hasLowerFlapPockets?: boolean;
    hasKangarooPocket?: boolean;
    hasDrawstrings?: boolean;
    hasBeltLoops?: boolean;
    hasCargoPockets?: boolean;
    foldSpineLayers?: number;
  };
}

/**
 * Unified 3D Garment Config (real metric proportions, 1 Three.js unit = 1 meter).
 * Reused across all 56 catalog items per base type and paired GLB paths.
 */
export const GARMENT_TYPE_CONFIG: Record<WardrobeItemType, GarmentTypeConfig> = {
  tee: {
    type: 'tee',
    label: 'Heavyweight Crew Tee',
    glbUrl: '/models/garments/tee.glb',
    defaultFabric: 'jersey',
    dimensions: {
      bodyWidthM: 0.49,
      totalSpanM: 0.62,
      lengthM: 0.72,
      thicknessM: 0.036,
      sleeveAngleDeg: 14,
      sleeveLengthM: 0.22,
      shoulderDropFromHookM: 0.115,
      secondaryWidthM: 0.49,
    },
    minGapM: 0.13,
    material: {
      sheen: 0.48,
      sheenRoughness: 0.8,
      roughness: 0.9,
      normalScale: 0.36,
    },
    motion: {
      hemFlutterAmpM: 0.0022,
      hemFlutterFreq: 1.9,
      clothLagStrength: 0.09,
    },
    features: {
      hasCollarRib: true,
    },
  },
  'oversized-tee': {
    type: 'oversized-tee',
    label: 'Boxy Drop-Shoulder Tee',
    glbUrl: '/models/garments/oversized-tee.glb',
    defaultFabric: 'jersey',
    dimensions: {
      bodyWidthM: 0.54,
      totalSpanM: 0.68,
      lengthM: 0.74,
      thicknessM: 0.04,
      sleeveAngleDeg: 14.5,
      sleeveLengthM: 0.25,
      shoulderDropFromHookM: 0.105,
      secondaryWidthM: 0.54,
    },
    minGapM: 0.13,
    material: {
      sheen: 0.5,
      sheenRoughness: 0.8,
      roughness: 0.91,
      normalScale: 0.38,
    },
    motion: {
      hemFlutterAmpM: 0.0022,
      hemFlutterFreq: 1.78,
      clothLagStrength: 0.1,
    },
    features: {
      hasCollarRib: true,
    },
  },
  'long-sleeve': {
    type: 'long-sleeve',
    label: 'Loopwheel Long Sleeve',
    glbUrl: '/models/garments/long-sleeve.glb',
    defaultFabric: 'jersey',
    dimensions: {
      bodyWidthM: 0.5,
      totalSpanM: 0.66,
      lengthM: 0.73,
      thicknessM: 0.038,
      sleeveAngleDeg: 10.5,
      sleeveLengthM: 0.58,
      shoulderDropFromHookM: 0.11,
      secondaryWidthM: 0.5,
    },
    minGapM: 0.13,
    material: {
      sheen: 0.48,
      sheenRoughness: 0.8,
      roughness: 0.9,
      normalScale: 0.38,
    },
    motion: {
      hemFlutterAmpM: 0.002,
      hemFlutterFreq: 1.85,
      clothLagStrength: 0.085,
    },
    features: {
      hasCollarRib: true,
    },
  },
  overshirt: {
    type: 'overshirt',
    label: 'Tailored Resort / Atelier Shirt',
    glbUrl: '/models/garments/overshirt.glb',
    defaultFabric: 'twill',
    dimensions: {
      bodyWidthM: 0.52,
      totalSpanM: 0.67,
      lengthM: 0.75,
      thicknessM: 0.04,
      sleeveAngleDeg: 11,
      sleeveLengthM: 0.59,
      shoulderDropFromHookM: 0.095,
      secondaryWidthM: 0.52,
    },
    minGapM: 0.13,
    material: {
      sheen: 0.45,
      sheenRoughness: 0.8,
      roughness: 0.87,
      normalScale: 0.42,
    },
    motion: {
      hemFlutterAmpM: 0.0018,
      hemFlutterFreq: 1.72,
      clothLagStrength: 0.07,
    },
    features: {
      hasCampCollar: true,
      buttonCount: 5,
      hasBreastPockets: true,
    },
  },
  hoodie: {
    type: 'hoodie',
    label: 'Heavyweight Fleece Hoodie',
    glbUrl: '/models/garments/hoodie.glb',
    defaultFabric: 'jersey',
    dimensions: {
      bodyWidthM: 0.54,
      totalSpanM: 0.7,
      lengthM: 0.75,
      thicknessM: 0.046,
      sleeveAngleDeg: 11.5,
      sleeveLengthM: 0.59,
      shoulderDropFromHookM: 0.095,
      secondaryWidthM: 0.54,
    },
    minGapM: 0.13,
    material: {
      sheen: 0.56,
      sheenRoughness: 0.8,
      roughness: 0.93,
      normalScale: 0.42,
    },
    motion: {
      hemFlutterAmpM: 0.0016,
      hemFlutterFreq: 1.65,
      clothLagStrength: 0.065,
    },
    features: {
      hasHood: true,
      hasKangarooPocket: true,
      hasDrawstrings: true,
    },
  },
  jacket: {
    type: 'jacket',
    label: 'Structured Outerwear / Noragi',
    glbUrl: '/models/garments/jacket.glb',
    defaultFabric: 'denim',
    dimensions: {
      bodyWidthM: 0.56,
      totalSpanM: 0.73,
      lengthM: 0.78,
      thicknessM: 0.048,
      sleeveAngleDeg: 10.5,
      sleeveLengthM: 0.61,
      shoulderDropFromHookM: 0.08,
      secondaryWidthM: 0.56,
    },
    minGapM: 0.14,
    material: {
      sheen: 0.44,
      sheenRoughness: 0.8,
      roughness: 0.88,
      normalScale: 0.46,
    },
    motion: {
      hemFlutterAmpM: 0.0014,
      hemFlutterFreq: 1.6,
      clothLagStrength: 0.055,
    },
    features: {
      hasLapels: true,
      buttonCount: 4,
      hasBreastPockets: true,
      hasLowerFlapPockets: true,
    },
  },
  trousers: {
    type: 'trousers',
    label: 'Pleated Tailored Trousers',
    glbUrl: '/models/garments/trousers.glb',
    defaultFabric: 'twill',
    dimensions: {
      bodyWidthM: 0.43,
      totalSpanM: 0.45,
      lengthM: 1.0,
      thicknessM: 0.066,
      sleeveAngleDeg: 0,
      sleeveLengthM: 0,
      shoulderDropFromHookM: 0.115,
      secondaryWidthM: 0.4,
    },
    minGapM: 0.14,
    material: {
      sheen: 0.44,
      sheenRoughness: 0.8,
      roughness: 0.88,
      normalScale: 0.4,
    },
    motion: {
      hemFlutterAmpM: 0.002,
      hemFlutterFreq: 1.7,
      clothLagStrength: 0.08,
    },
    features: {
      hasBeltLoops: true,
    },
  },
  cargo: {
    type: 'cargo',
    label: 'Articulated Bellows Cargo',
    glbUrl: '/models/garments/cargo.glb',
    defaultFabric: 'twill',
    dimensions: {
      bodyWidthM: 0.45,
      totalSpanM: 0.49,
      lengthM: 1.02,
      thicknessM: 0.072,
      sleeveAngleDeg: 0,
      sleeveLengthM: 0,
      shoulderDropFromHookM: 0.115,
      secondaryWidthM: 0.41,
    },
    minGapM: 0.14,
    material: {
      sheen: 0.42,
      sheenRoughness: 0.8,
      roughness: 0.89,
      normalScale: 0.44,
    },
    motion: {
      hemFlutterAmpM: 0.0018,
      hemFlutterFreq: 1.65,
      clothLagStrength: 0.07,
    },
    features: {
      hasBeltLoops: true,
      hasCargoPockets: true,
    },
  },
  shorts: {
    type: 'shorts',
    label: 'Architectural Atelier Shorts',
    glbUrl: '/models/garments/shorts.glb',
    defaultFabric: 'twill',
    dimensions: {
      bodyWidthM: 0.44,
      totalSpanM: 0.46,
      lengthM: 0.5,
      thicknessM: 0.056,
      sleeveAngleDeg: 0,
      sleeveLengthM: 0,
      shoulderDropFromHookM: 0.115,
      secondaryWidthM: 0.4,
    },
    minGapM: 0.14,
    material: {
      sheen: 0.48,
      sheenRoughness: 0.8,
      roughness: 0.89,
      normalScale: 0.4,
    },
    motion: {
      hemFlutterAmpM: 0.002,
      hemFlutterFreq: 1.85,
      clothLagStrength: 0.08,
    },
    features: {
      hasDrawstrings: true,
    },
  },
  'folded-tee': {
    type: 'folded-tee',
    label: 'Plinth Folded Archive Stack',
    glbUrl: '/models/garments/folded-tee.glb',
    defaultFabric: 'jersey',
    dimensions: {
      bodyWidthM: 0.36,
      totalSpanM: 0.38,
      lengthM: 0.11,
      thicknessM: 0.44,
      sleeveAngleDeg: 0,
      sleeveLengthM: 0,
      shoulderDropFromHookM: 0,
      secondaryWidthM: 0.36,
    },
    minGapM: 0.14,
    material: {
      sheen: 0.5,
      sheenRoughness: 0.8,
      roughness: 0.91,
      normalScale: 0.38,
    },
    motion: {
      hemFlutterAmpM: 0,
      hemFlutterFreq: 0,
      clothLagStrength: 0,
    },
    features: {
      foldSpineLayers: 3,
    },
  },
  cap: {
    type: 'cap',
    label: '6-Panel Crown Cap',
    glbUrl: '/models/garments/cap.glb',
    defaultFabric: 'twill',
    dimensions: {
      bodyWidthM: 0.24,
      totalSpanM: 0.26,
      lengthM: 0.14,
      thicknessM: 0.28,
      sleeveAngleDeg: 0,
      sleeveLengthM: 0,
      shoulderDropFromHookM: 0,
      secondaryWidthM: 0.24,
    },
    minGapM: 0.14,
    material: {
      sheen: 0.42,
      sheenRoughness: 0.8,
      roughness: 0.86,
      normalScale: 0.42,
    },
    motion: {
      hemFlutterAmpM: 0,
      hemFlutterFreq: 0,
      clothLagStrength: 0,
    },
    features: {},
  },
  tote: {
    type: 'tote',
    label: 'Heavy Sailcloth Gusset Tote',
    glbUrl: '/models/garments/tote.glb',
    defaultFabric: 'linen',
    dimensions: {
      bodyWidthM: 0.36,
      totalSpanM: 0.38,
      lengthM: 0.4,
      thicknessM: 0.13,
      sleeveAngleDeg: 0,
      sleeveLengthM: 0,
      shoulderDropFromHookM: 0,
      secondaryWidthM: 0.36,
    },
    minGapM: 0.14,
    material: {
      sheen: 0.52,
      sheenRoughness: 0.8,
      roughness: 0.92,
      normalScale: 0.48,
    },
    motion: {
      hemFlutterAmpM: 0,
      hemFlutterFreq: 0,
      clothLagStrength: 0,
    },
    features: {
      hasBreastPockets: true,
    },
  },
};

/**
 * Selects exact weave/knit PBR normal + roughness map per garment item:
 * - Côte linen / flax items -> linen slub
 * - Jackets & denim cargos -> denim twill
 * - Overshirts, tailored trousers, cargos, caps -> diagonal twill
 * - Tees, hoodies, knitwear -> fine cotton jersey
 */
export function resolveFabricKindForItem(item: WardrobeItem): GarmentFabricKind {
  const detailsText = item.fabricDetails.join(' ').toLowerCase();
  if (
    item.capsule === 'cote' &&
    (item.type === 'overshirt' ||
      item.type === 'trousers' ||
      item.type === 'shorts' ||
      item.type === 'tote' ||
      detailsText.includes('linen') ||
      detailsText.includes('flax'))
  ) {
    return 'linen';
  }
  if (
    detailsText.includes('denim') ||
    detailsText.includes('selvedge') ||
    detailsText.includes('sashiko') ||
    item.type === 'jacket'
  ) {
    return 'denim';
  }
  return GARMENT_TYPE_CONFIG[item.type].defaultFabric;
}
