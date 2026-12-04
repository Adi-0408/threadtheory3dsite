import type { WardrobeCapsuleId } from '../data/wardrobe';

export type WardrobeQualityTier = 'low' | 'medium' | 'high';
export type WardrobeAtlasResolution = '1k' | '2k';

export interface CapsulePalette {
  accentColor: string;
  wordColor: string;
  keyLightColor: string;
  rimLightColor: string;
  fogColor: string;
  fogDensity: number;
  wallTint: string;
  glowColor: string;
}

export interface WardrobeCapsuleConfig {
  id: WardrobeCapsuleId;
  index: '01' | '02' | '03';
  badge: string;
  pillLabel: string;
  dropLine: string;
  title: string;
  gsmLine: string;
  description: string;
  word: string;
  alcoveX: number;
  scrollTargetProgress: number;
  scrollRange: [number, number];
  palette: CapsulePalette;
}

export const CAMERA_CONFIG = {
  /** Frame-rate independent damping lambda (~7 => smoothTime ~0.14s) */
  lambda: 5.5,
  smoothTime: 0.14,
  /** ~50mm architectural portrait/editorial focal length equivalents (35-40 deg) */
  landscapeFov: 38,
  portraitFov: 39,
};

export const PENDULUM_PHYSICS = {
  /** Semi-implicit Euler spring stiffness */
  stiffness: 38,
  /** Semi-implicit Euler spring damping */
  damping: 6,
  /** Clamp frame delta to 1/30s for integration stability */
  maxDelta: 1 / 30,
  /** Maximum swing clamp in radians (~25deg) */
  maxAngleRad: 0.44,
  cameraImpulse: 0.28,
  dragImpulse: 0.72,
  collisionRestitution: 0.72,
  /** Gentle continuous micro-sway amplitude & frequency so static racks feel alive */
  idleSwayAmplitude: 0.012,
  idleSwayFreq: 1.22,
  /** Neighbor lean-away angle on hover (~1.5 degrees so neighboring shoulders never collide) */
  neighborAvoidanceRad: 0.026,
};

export const RAIL_DRAG_CONFIG = {
  velocitySampleCount: 5,
  /** Per 60fps-normalized frame velocity retention */
  inertiaFriction60fps: 0.92,
  /** Velocity magnitude below which soft snap engages */
  snapVelocityThreshold: 0.14,
  snapSmoothTime: 0.16,
  /** Overscroll resistance past ends */
  rubberBandFactor: 0.34,
  overdragMaxWorld: 0.92,
};

export const HOVER_CONFIG = {
  debounceMs: 80,
  flipSmoothTime: 0.15,
  transformSmoothTime: 0.12,
  /** +2cm upward hover lift requested in motion refinement */
  liftY: 0.02,
  scale: 1.025,
  /** Gentle ~12 degree boutique presentation turn toward camera on hover */
  turnTowardCamRad: (12 * Math.PI) / 180,
};

export const PULL_INTERACTION_CONFIG = {
  directionLockPx: 8,
  detachThresholdPx: 120,
  maxPullPx: 185,
  bezierFlightDurationSec: 0.7,
  bezierReturnDurationSec: 0.56,
  returnSwingImpulse: 2.3,
};

/** Exact rubber-band offset curve specified for pull-down resistance */
export function computePullRubberOffset(pullPx: number): number {
  const clamped = Math.max(0, Math.min(PULL_INTERACTION_CONFIG.maxPullPx, pullPx));
  return (clamped * 0.55) / (1 + clamped * 0.004);
}

export const FILTER_CONFIG = {
  staggerSec: 0.03,
  slideDownY: -0.46,
  repackSmoothTime: 0.18,
};

/**
 * True metric boutique dimensions (1 unit = 1 meter):
 * - At most 5 upper garments fit cleanly inside railVisibleHalfSpan (2.06m) with 13-14cm air gaps
 * - Clear 38cm air between upper hems (+0.40m) and lower rail (+0.02m)
 * - 4 bottoms centered directly underneath above a matte honed stone plinth (-1.26m)
 */
export const ALCOVE_DIMENSIONS = {
  spacingX: 8.6,
  width: 5.05,
  height: 3.52,
  depth: 2.65,
  railVisibleHalfSpan: 2.04,
  upperRailY: 1.24,
  upperRailZ: -0.14,
  lowerRailY: 0.02,
  lowerRailZ: 0.16,
  plinthY: -1.26,
  plinthZ: 0.44,
  floorY: -1.5,
  ceilingY: 1.98,
  ledStripY: 1.68,
};

export const QUALITY_TIER_SETTINGS: Record<
  WardrobeQualityTier,
  {
    volumetricSegments: number;
    fogDensityMultiplier: number;
    enableReflections: boolean;
    envResolution: number;
    enableShadows: boolean;
    shadowMapSize: number;
    enableAO: boolean;
    enableBloom: boolean;
    enableDOF: boolean;
    enableVignette: boolean;
  }
> = {
  low: {
    volumetricSegments: 10,
    fogDensityMultiplier: 0.72,
    enableReflections: false,
    envResolution: 64,
    enableShadows: false,
    shadowMapSize: 512,
    enableAO: false,
    enableBloom: false,
    enableDOF: false,
    enableVignette: true,
  },
  medium: {
    volumetricSegments: 16,
    fogDensityMultiplier: 0.88,
    enableReflections: true,
    envResolution: 64,
    enableShadows: true,
    shadowMapSize: 1024,
    enableAO: false,
    enableBloom: false,
    enableDOF: false,
    enableVignette: true,
  },
  high: {
    volumetricSegments: 24,
    fogDensityMultiplier: 1.0,
    enableReflections: true,
    envResolution: 128,
    enableShadows: true,
    shadowMapSize: 2048,
    enableAO: true,
    enableBloom: true,
    enableDOF: true,
    enableVignette: true,
  },
};

export function detectAtlasTier(): WardrobeAtlasResolution {
  if (typeof window === 'undefined') return '2k';
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (window.innerWidth < 1024 || (typeof mem === 'number' && mem <= 4)) {
    return '1k';
  }
  return '2k';
}

export function detectInitialQualityTier(): WardrobeQualityTier {
  if (typeof window === 'undefined') return 'high';
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  if (window.innerWidth < 768 || (typeof mem === 'number' && mem <= 2)) {
    return 'low';
  }
  if (window.innerWidth < 1024 || (typeof mem === 'number' && mem <= 4)) {
    return 'medium';
  }
  return 'high';
}

export function detectDprBounds(): [number, number] {
  if (typeof window === 'undefined') return [1, 1.5];
  const isPhoneSized =
    window.innerWidth < 768 || (navigator.maxTouchPoints > 0 && window.innerWidth < 900);
  return isPhoneSized ? [0.75, 1.25] : [1, 1.5];
}

export const WARDROBE_CAPSULES: WardrobeCapsuleConfig[] = [
  {
    id: 'nocturne',
    index: '01',
    badge: 'CAPSULE 01 / 03',
    pillLabel: '01 NOCTURNE',
    dropLine: 'DROP 01 · OBSIDIAN & CRIMSON ARCHIVE',
    title: 'NOCTURNE ARCHIVE',
    gsmLine: '300–520 GSM COTTON JERSEY & FRENCH TERRY',
    description:
      'Architectural obsidian silhouettes suspended on brushed steel rails. Heavyweight wing and arterial tees, structured hoods, ripstop cargos, and plinth-folded box editions.',
    word: 'NOCTURNE',
    alcoveX: -ALCOVE_DIMENSIONS.spacingX,
    scrollTargetProgress: 0.34,
    scrollRange: [0.0, 0.48],
    palette: {
      accentColor: '#DF2B3E',
      wordColor: '#D43445',
      keyLightColor: '#FFF2E0',
      rimLightColor: '#D6E6F8',
      fogColor: '#0A0A0D',
      fogDensity: 0.024,
      wallTint: '#111115',
      glowColor: '#8B1A26',
    },
  },
  {
    id: 'cote',
    index: '02',
    badge: 'CAPSULE 02 / 03',
    pillLabel: '02 CÔTE',
    dropLine: 'RESORT LINEN & MARITIME TAILORING',
    title: 'CÔTE & BOTANICA',
    gsmLine: '140–290 GSM VISCOSE CREPE & BELGIAN FLAX',
    description:
      'Sun-washed French resort shirting, Breton knits, oceanic crests, raw flax trousers, and herringbone ecru cargos hung above unbleached sailcloth gallery totes.',
    word: 'CÔTE',
    alcoveX: 0,
    scrollTargetProgress: 0.65,
    scrollRange: [0.48, 0.77],
    palette: {
      accentColor: '#5B9BC2',
      wordColor: '#76ACC9',
      keyLightColor: '#FFF4E6',
      rimLightColor: '#D2E6F7',
      fogColor: '#0B0F13',
      fogDensity: 0.022,
      wallTint: '#11161C',
      glowColor: '#29506E',
    },
  },
  {
    id: 'kyoto',
    index: '03',
    badge: 'CAPSULE 03 / 03',
    pillLabel: '03 KYOTO',
    dropLine: 'SUMI INK · VERMILION · WASHI COTTON',
    title: 'KYOTO & ESSENTIALS',
    gsmLine: '130–510 GSM SILK TWILL & LOOPWHEEL KNITS',
    description:
      'Wakayama circular-knit Enso and Torii tees paired with indigo Noragi jackets, pleated hakama gabardine trousers, and mineral ink utility editions.',
    word: 'KYOTO',
    alcoveX: ALCOVE_DIMENSIONS.spacingX,
    scrollTargetProgress: 0.86,
    scrollRange: [0.77, 1.0],
    palette: {
      accentColor: '#D94932',
      wordColor: '#5E8A6E',
      keyLightColor: '#FFF2E3',
      rimLightColor: '#D4E6E2',
      fogColor: '#0A0E0D',
      fogDensity: 0.023,
      wallTint: '#0E1513',
      glowColor: '#325440',
    },
  },
];
