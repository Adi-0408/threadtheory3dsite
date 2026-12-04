import * as THREE from 'three';
import { useTexture } from '@react-three/drei';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { GARMENT_TYPE_CONFIG } from '../../config/garmentConfig';
import { WardrobeAtlasResolution, WARDROBE_CAPSULES } from '../../config/wardrobeConfig';
import { getWardrobeItemsByCapsule, WardrobeItem, WardrobeItemType } from '../../data/wardrobe';
import { warmupGarmentGlbModel } from './garmentGeometry';
import { proceduralSvgToDataUri, renderClothPrintSvg } from './proceduralSvg';

const textureCache = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();
const preloadedCapsules = new Set<string>();
let ktx2Loader: KTX2Loader | null = null;

/** Initializes local Basis/KTX2 transcoder if `.ktx2` print atlases are supplied */
export function getKtx2Loader(renderer?: THREE.WebGLRenderer): KTX2Loader {
  if (!ktx2Loader) {
    ktx2Loader = new KTX2Loader();
    ktx2Loader.setTranscoderPath('/basis/');
  }
  if (renderer) {
    ktx2Loader.detectSupport(renderer);
  }
  return ktx2Loader;
}

/** Resolves tiered 1K or 2K WebP packed atlas path */
export function resolveAtlasUrlForTier(itemId: string, tier: WardrobeAtlasResolution): string {
  return `/wardrobe-atlases/${tier}/${itemId}-atlas.webp`;
}

/**
 * Staged per-alcove preloading: preloads Alcove 0 on mount and lazily preloads
 * Alcove i+1 during the hold phase of Alcove i to prevent scroll VRAM spikes on phones.
 */
export function schedulePreloadAlcoveAtlases(
  capsuleIndex: number,
  tier: WardrobeAtlasResolution
): void {
  if (typeof window === 'undefined') return;
  const cap = WARDROBE_CAPSULES[capsuleIndex];
  if (!cap) return;

  const key = `${cap.id}:${tier}`;
  if (preloadedCapsules.has(key)) return;
  preloadedCapsules.add(key);

  const items = getWardrobeItemsByCapsule(cap.id);
  const urls = items.map((item) => resolveAtlasUrlForTier(item.id, tier));

  const run = () => {
    for (const item of items) {
      warmupGarmentGlbModel(item.type);
    }
    try {
      useTexture.preload(urls);
    } catch {
      for (const u of urls) {
        loadCachedTexture(u);
      }
    }
  };

  const ric = (
    window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;

  if (typeof ric === 'function') {
    ric(run, { timeout: 900 });
  } else {
    window.setTimeout(run, 180);
  }
}

export function loadProceduralSvgTexture(
  item: WardrobeItem,
  side: 'front' | 'back' = 'front'
): THREE.Texture {
  const key = `svg:${item.id}:${item.type}:${side}`;
  const existing = textureCache.get(key);
  if (existing) return existing;

  const uri = proceduralSvgToDataUri(renderClothPrintSvg(item, side));
  const tex = loader.load(uri, (loaded) => {
    loaded.colorSpace = THREE.SRGBColorSpace;
    loaded.anisotropy = 8;
    loaded.needsUpdate = true;
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function loadCachedTexture(
  url: string,
  fallbackItem?: WardrobeItem,
  fallbackSide: 'front' | 'back' = 'front',
  renderer?: THREE.WebGLRenderer
): THREE.Texture {
  const existing = textureCache.get(url);
  if (existing) return existing;

  if (url.endsWith('.ktx2') && renderer) {
    const placeholder = new THREE.DataTexture(new Uint8Array([32, 32, 36, 255]), 1, 1, THREE.RGBAFormat);
    placeholder.colorSpace = THREE.SRGBColorSpace;
    placeholder.needsUpdate = true;
    textureCache.set(url, placeholder);
    getKtx2Loader(renderer).load(url, (compressedTex) => {
      compressedTex.colorSpace = THREE.SRGBColorSpace;
      compressedTex.anisotropy = 8;
      compressedTex.needsUpdate = true;
      textureCache.set(url, compressedTex);
    });
    return placeholder;
  }

  const tex = loader.load(
    url,
    (loaded) => {
      loaded.colorSpace = THREE.SRGBColorSpace;
      loaded.anisotropy = 8;
      loaded.needsUpdate = true;
    },
    undefined,
    () => {
      if (fallbackItem) {
        const uri = proceduralSvgToDataUri(renderClothPrintSvg(fallbackItem, fallbackSide));
        loader.load(uri, (svgTex) => {
          tex.image = svgTex.image;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          svgTex.dispose();
        });
      }
    }
  );
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  textureCache.set(url, tex);
  return tex;
}

export interface SilhouetteDimensions {
  width: number;
  height: number;
  curveDepth: number;
}

/** Exposes real-world metric dimensions cleanly from GARMENT_TYPE_CONFIG */
export function dimensionsForType(type: WardrobeItemType): SilhouetteDimensions {
  const d = GARMENT_TYPE_CONFIG[type].dimensions;
  return {
    width: d.totalSpanM,
    height: d.lengthM,
    curveDepth: d.thicknessM,
  };
}
