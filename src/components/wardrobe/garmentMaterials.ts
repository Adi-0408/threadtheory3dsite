import * as THREE from 'three';
import {
  GARMENT_TYPE_CONFIG,
  GarmentFabricKind,
  resolveFabricKindForItem,
} from '../../config/garmentConfig';
import type { WardrobeItem } from '../../data/wardrobe';

export interface GarmentShaderUniforms {
  uTime: { value: number };
  uPhase: { value: number };
  uHeight: { value: number };
  uTopY: { value: number };
  uFlutterAmp: { value: number };
  uRotLag: { value: number };
  uHoverBright: { value: number };
  uEdgeFade: { value: number };
}

export interface GarmentMaterialSet {
  bodyMat: THREE.MeshPhysicalMaterial;
  ribMat: THREE.MeshPhysicalMaterial;
  pocketMat: THREE.MeshPhysicalMaterial;
  buttonMat: THREE.MeshPhysicalMaterial;
  cordMat: THREE.MeshPhysicalMaterial;
  uniforms: GarmentShaderUniforms;
}

function adjustColorHex(hex: string, deltaLum: number): THREE.Color {
  const c = new THREE.Color(hex);
  if (deltaLum >= 0) {
    c.lerp(new THREE.Color('#FAF7F0'), Math.min(1, deltaLum));
  } else {
    c.lerp(new THREE.Color('#09090B'), Math.min(1, -deltaLum));
  }
  return c;
}

/** Deterministic PRNG for seamless procedural weave textures */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Converts a seamless scalar heightfield [0..1] into tangent-space RGB normal DataTexture */
function heightfieldToNormalDataTexture(
  size: number,
  heightFn: (x: number, y: number, n: () => number) => number,
  strength: number,
  seed: number,
  repeatX: number,
  repeatY: number
): { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } {
  const rand = mulberry32(seed);
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      heights[y * size + x] = heightFn(x, y, rand);
    }
  }

  const normalData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const ym1 = (y - 1 + size) % size;
    const yp1 = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm1 = (x - 1 + size) % size;
      const xp1 = (x + 1) % size;

      const hL = heights[y * size + xm1];
      const hR = heights[y * size + xp1];
      const hD = heights[ym1 * size + x];
      const hU = heights[yp1 * size + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const len = Math.hypot(dx, dy, 1);

      const idx = (y * size + x) * 4;
      normalData[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;

      // Recesses slightly rougher (~0.97) than thread crowns (~0.84)
      const h = heights[y * size + x];
      const rVal = Math.round(THREE.MathUtils.clamp(0.84 + (1 - h) * 0.14, 0.8, 0.99) * 255);
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const normalMap = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(repeatX, repeatY);
  normalMap.magFilter = THREE.LinearFilter;
  normalMap.minFilter = THREE.LinearMipmapLinearFilter;
  normalMap.generateMipmaps = true;
  normalMap.anisotropy = 4;
  normalMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.generateMipmaps = true;
  roughnessMap.needsUpdate = true;

  return { normalMap, roughnessMap };
}

const fabricMapsCache = new Map<
  GarmentFabricKind,
  { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture }
>();

export function getFabricMaps(
  kind: GarmentFabricKind
): { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } {
  const existing = fabricMapsCache.get(kind);
  if (existing) return existing;

  let maps: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture };
  if (kind === 'jersey') {
    maps = heightfieldToNormalDataTexture(
      128,
      (x, y, rand) => {
        // Ultra-fine knit jersey stitch columns tiled densely
        const wale = (x % 4) / 4;
        const vShape = Math.sin(((y + (wale < 0.5 ? x : -x)) * Math.PI * 2) / 4) * 0.35;
        const col = Math.sin((x * Math.PI * 2) / 4) * 0.35;
        return 0.5 + col + vShape * 0.45 + (rand() - 0.5) * 0.14;
      },
      1.1,
      101,
      28,
      28
    );
  } else if (kind === 'twill') {
    maps = heightfieldToNormalDataTexture(
      128,
      (x, y, rand) => {
        // Fine 45deg 2/1 diagonal micro-twill weave
        const diag = Math.sin(((x + y) * Math.PI * 2) / 4) * 0.44;
        const fine = Math.sin(((x - y) * Math.PI * 2) / 8) * 0.12;
        return 0.5 + diag + fine + (rand() - 0.5) * 0.08;
      },
      1.2,
      202,
      28,
      28
    );
  } else if (kind === 'linen') {
    maps = heightfieldToNormalDataTexture(
      128,
      (x, y, rand) => {
        // Organic Belgian linen irregular slub warp + weft crossing
        const warpSlub = Math.sin((x * Math.PI * 2) / 6) * (0.28 + 0.22 * Math.sin(y * 0.31));
        const weftSlub = Math.sin((y * Math.PI * 2) / 6) * (0.28 + 0.22 * Math.cos(x * 0.29));
        return 0.5 + (warpSlub + weftSlub) * 0.5 + (rand() - 0.5) * 0.22;
      },
      1.35,
      303,
      24,
      24
    );
  } else {
    // Denim 3/1 steep fine twill
    maps = heightfieldToNormalDataTexture(
      128,
      (x, y, rand) => {
        const diag = Math.sin(((x * 2 + y) * Math.PI * 2) / 5) * 0.48;
        return 0.5 + diag + (rand() - 0.5) * 0.14;
      },
      1.45,
      404,
      26,
      26
    );
  }

  fabricMapsCache.set(kind, maps);
  return maps;
}

let ribMapsCache: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;
export function getRibMaps() {
  if (ribMapsCache) return ribMapsCache;
  ribMapsCache = heightfieldToNormalDataTexture(
    128,
    (x, y, rand) => {
      const rib = Math.sin((x * Math.PI * 2) / 8) * 0.55;
      const cross = Math.sin((y * Math.PI * 2) / 6) * 0.14;
      return 0.5 + rib + cross + (rand() - 0.5) * 0.08;
    },
    2.4,
    505,
    18,
    8
  );
  return ribMapsCache;
}

let wovenLabelCache: THREE.CanvasTexture | null = null;
/** Crisp woven inner-neck satin brand label reading "THREAD THEORY" */
export function getWovenBrandLabelTexture(): THREE.CanvasTexture {
  if (wovenLabelCache) return wovenLabelCache;
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#121215';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle woven border stitch line
    ctx.strokeStyle = 'rgba(235, 229, 217, 0.35)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

    ctx.fillStyle = '#EAE4D8';
    ctx.font = '600 22px "Space Grotesk", "Archivo", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('THREAD THEORY', canvas.width / 2, canvas.height / 2 + 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  wovenLabelCache = tex;
  return tex;
}

let walnutWoodCache: { map: THREE.CanvasTexture; normalMap: THREE.DataTexture } | null = null;
export function getWalnutWoodTextures() {
  if (walnutWoodCache) return walnutWoodCache;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 256, 0);
    grad.addColorStop(0, '#3C2516');
    grad.addColorStop(0.5, '#533521');
    grad.addColorStop(1, '#3B2415');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const rand = mulberry32(707);
    for (let i = 0; i < 140; i++) {
      const y = rand() * 256;
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(24,13,6,0.38)' : 'rgba(118,80,50,0.22)';
      ctx.lineWidth = 0.8 + rand() * 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + (rand() - 0.5) * 6, 170, y + (rand() - 0.5) * 6, 256, y);
      ctx.stroke();
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const { normalMap } = heightfieldToNormalDataTexture(
    128,
    (x, y, rand) => 0.5 + Math.sin(y * 0.45 + Math.sin(x * 0.08) * 1.4) * 0.3 + (rand() - 0.5) * 0.1,
    1.1,
    709,
    2,
    4
  );

  walnutWoodCache = { map, normalMap };
  return walnutWoodCache;
}

let brushedSteelMapsCache: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;
export function getBrushedSteelMaps() {
  if (brushedSteelMapsCache) return brushedSteelMapsCache;
  brushedSteelMapsCache = heightfieldToNormalDataTexture(
    128,
    (x, y, rand) => 0.5 + Math.sin(y * 1.9 + Math.sin(x * 0.12) * 0.6) * 0.25 + (rand() - 0.5) * 0.2,
    0.85,
    808,
    8,
    1
  );
  return brushedSteelMapsCache;
}

let plasterMapsCache: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;
export function getWallPlasterMaps() {
  if (plasterMapsCache) return plasterMapsCache;
  plasterMapsCache = heightfieldToNormalDataTexture(
    128,
    (x, y, rand) => {
      const n1 = Math.sin(x * 0.16) * Math.cos(y * 0.14) * 0.28;
      const n2 = Math.sin((x + y) * 0.09) * 0.18;
      return 0.5 + n1 + n2 + (rand() - 0.5) * 0.35;
    },
    1.25,
    909,
    4,
    3
  );
  return plasterMapsCache;
}

let stoneMapsCache: { normalMap: THREE.DataTexture; roughnessMap: THREE.DataTexture } | null = null;
export function getPlinthStoneMaps() {
  if (stoneMapsCache) return stoneMapsCache;
  stoneMapsCache = heightfieldToNormalDataTexture(
    128,
    (x, y, rand) => {
      const mineral = Math.sin(x * 0.25 + y * 0.17) * 0.22;
      return 0.5 + mineral + (rand() - 0.5) * 0.28;
    },
    0.95,
    991,
    6,
    2
  );
  return stoneMapsCache;
}

/**
 * Attaches physical cloth vertex micro-flutter (~2mm hem wave), flip/pull cloth lag,
 * soft woven ink modulation inside folds, and graceful rail-edge dissolve fade.
 */
function attachClothShaderHooks(
  mat: THREE.MeshPhysicalMaterial,
  uniforms: GarmentShaderUniforms,
  includeEdgeFade: boolean
) {
  mat.customProgramCacheKey = () => (includeEdgeFade ? 'tt-cloth-fade-v1' : 'tt-cloth-static-v1');
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uPhase = uniforms.uPhase;
    shader.uniforms.uHeight = uniforms.uHeight;
    shader.uniforms.uTopY = uniforms.uTopY;
    shader.uniforms.uFlutterAmp = uniforms.uFlutterAmp;
    shader.uniforms.uRotLag = uniforms.uRotLag;
    shader.uniforms.uHoverBright = uniforms.uHoverBright;
    shader.uniforms.uEdgeFade = uniforms.uEdgeFade;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uPhase;
        uniform float uHeight;
        uniform float uTopY;
        uniform float uFlutterAmp;
        uniform float uRotLag;
        varying vec2 vClothMicroUv;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vClothMicroUv = position.xy * 28.0;
        float ttNormY = clamp((uTopY - position.y) / max(0.2, uHeight), 0.0, 1.0);
        float ttWeight = ttNormY * ttNormY;
        float ttFlutter = sin(uTime * 1.9 + uPhase + position.x * 7.5) * uFlutterAmp * ttWeight;
        transformed.z += ttFlutter;
        transformed.x += sin(uTime * 1.45 + uPhase + position.y * 5.0) * (uFlutterAmp * 0.4) * ttWeight;
        // Hem inertia lag trailing hanger Y rotation cleanly
        float ttLagAngle = uRotLag * ttWeight;
        float ttSinL = sin(ttLagAngle);
        float ttCosL = cos(ttLagAngle);
        float ttLx = transformed.x * ttCosL + transformed.z * ttSinL;
        float ttLz = -transformed.x * ttSinL + transformed.z * ttCosL;
        transformed.x = ttLx;
        transformed.z = ttLz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uHoverBright;
        uniform float uEdgeFade;
        varying vec2 vClothMicroUv;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // Soft printed-into-weave grain so artwork blends into cloth fibers
        float ttInkMicro = 0.96 + 0.04 * fract(sin(dot(vClothMicroUv * 12.0, vec2(12.9898, 78.233))) * 43758.5453);
        diffuseColor.rgb *= ttInkMicro * uHoverBright;
        ${includeEdgeFade ? 'diffuseColor.a *= uEdgeFade;' : ''}`
      );
  };
}

/**
 * Builds the complete PBR material set per garment item with fabric-specific normal/roughness
 * maps, sheen, dyed base pigment, baked AO, 3D hardware trim, and cloth motion uniforms.
 */
export function createGarmentMaterialSet(
  item: WardrobeItem,
  atlasTex: THREE.Texture,
  idlePhase: number,
  hangOriginY: number
): GarmentMaterialSet {
  const cfg = GARMENT_TYPE_CONFIG[item.type];
  const fabricKind = resolveFabricKindForItem(item);
  const { normalMap, roughnessMap } = getFabricMaps(fabricKind);
  const { normalMap: ribNormalMap, roughnessMap: ribRoughnessMap } = getRibMaps();

  const sheenTint = adjustColorHex(item.baseHex, 0.25);
  const trimTone = adjustColorHex(item.baseHex, -0.04);

  const uniforms: GarmentShaderUniforms = {
    uTime: { value: 0 },
    uPhase: { value: idlePhase },
    uHeight: { value: cfg.dimensions.lengthM },
    uTopY: { value: hangOriginY },
    uFlutterAmp: { value: cfg.motion.hemFlutterAmpM },
    uRotLag: { value: 0 },
    uHoverBright: { value: 1 },
    uEdgeFade: { value: 1 },
  };

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: atlasTex,
    normalMap,
    normalScale: new THREE.Vector2(cfg.material.normalScale, cfg.material.normalScale),
    roughnessMap,
    roughness: cfg.material.roughness,
    metalness: 0,
    sheen: cfg.material.sheen,
    sheenRoughness: cfg.material.sheenRoughness,
    sheenColor: sheenTint,
    vertexColors: true,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: true,
  });
  attachClothShaderHooks(bodyMat, uniforms, true);

  const isKnitRib =
    item.type === 'tee' ||
    item.type === 'oversized-tee' ||
    item.type === 'long-sleeve' ||
    item.type === 'hoodie';

  const ribMat = new THREE.MeshPhysicalMaterial({
    color: trimTone,
    normalMap: isKnitRib ? ribNormalMap : normalMap,
    normalScale: new THREE.Vector2(
      cfg.material.normalScale * (isKnitRib ? 1.15 : 0.95),
      cfg.material.normalScale * (isKnitRib ? 1.15 : 0.95)
    ),
    roughnessMap: isKnitRib ? ribRoughnessMap : roughnessMap,
    roughness: cfg.material.roughness,
    metalness: 0,
    sheen: cfg.material.sheen * 0.9,
    sheenRoughness: cfg.material.sheenRoughness,
    sheenColor: sheenTint,
    vertexColors: true,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: true,
  });
  attachClothShaderHooks(ribMat, uniforms, true);

  const usePatternedPocket =
    item.type === 'overshirt' || item.type === 'cap' || item.type === 'tote';

  const pocketMat = new THREE.MeshPhysicalMaterial({
    map: usePatternedPocket ? atlasTex : null,
    color: usePatternedPocket ? '#FFFFFF' : adjustColorHex(item.baseHex, -0.03),
    normalMap,
    normalScale: new THREE.Vector2(cfg.material.normalScale, cfg.material.normalScale),
    roughnessMap,
    roughness: cfg.material.roughness,
    metalness: 0,
    sheen: cfg.material.sheen,
    sheenRoughness: cfg.material.sheenRoughness,
    sheenColor: sheenTint,
    vertexColors: true,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: true,
  });
  attachClothShaderHooks(pocketMat, uniforms, true);

  const isLightGarment =
    item.capsule === 'cote' ||
    new THREE.Color(item.baseHex).getHSL({ h: 0, s: 0, l: 0 }).l > 0.45;

  const buttonMat = new THREE.MeshPhysicalMaterial({
    color: isLightGarment ? '#EDE8DB' : '#25262C',
    roughness: 0.24,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.18,
  });

  const cordMat = new THREE.MeshPhysicalMaterial({
    color: item.secondaryHex || (isLightGarment ? '#EBE6DC' : '#282930'),
    normalMap: ribNormalMap,
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.88,
    metalness: 0,
    sheen: 0.4,
    sheenRoughness: 0.82,
    vertexColors: true,
  });
  attachClothShaderHooks(cordMat, uniforms, false);

  return {
    bodyMat,
    ribMat,
    pocketMat,
    buttonMat,
    cordMat,
    uniforms,
  };
}
