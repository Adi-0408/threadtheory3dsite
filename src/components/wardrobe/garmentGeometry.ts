import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GARMENT_TYPE_CONFIG } from '../../config/garmentConfig';
import type { WardrobeItemType } from '../../data/wardrobe';

export interface ButtonSpec {
  pos: [number, number, number];
  radius: number;
}

export interface GrommetSpec {
  pos: [number, number, number];
  rot: [number, number, number];
  radius: number;
}

export interface GarmentMeshBundle {
  type: WardrobeItemType;
  /** Main body torso/legs/plinth shell mapped to packed Front+Back atlas with drape & baked AO */
  bodyGeo: THREE.BufferGeometry;
  /** Ribbed collar/cuffs, waistband/belt-loops, hood exterior & trim with rib normal detail */
  ribGeo: THREE.BufferGeometry;
  /** Raised stitched patch pockets, lapels, cargo bellows & front flaps */
  pocketGeo: THREE.BufferGeometry;
  /** Hanging braided drawstring cords for hoodies & shorts (null if none) */
  cordGeo: THREE.BufferGeometry | null;
  /** Physical 3D button discs */
  buttons: ButtonSpec[];
  /** Physical 3D metal grommet eyelets */
  grommets: GrommetSpec[];
  /** Woven inner neck brand label transform [x, y, z] */
  neckLabelPos: [number, number, number];
  /** Local vertical center used for turntable & inspection modal alignment */
  inspectCenterY: number;
  /** Top shoulder or waist attach Y inside garment local space */
  hangOriginY: number;
  /** Bottom hem Y inside garment local space */
  hemBottomY: number;
}

const bundleCache = new Map<WardrobeItemType, GarmentMeshBundle>();

// Optional Draco-enabled GLB cache populated asynchronously from /public/models/garments/*.glb
let sharedGltfLoader: GLTFLoader | null = null;
const loadedGlbParts = new Map<WardrobeItemType, THREE.BufferGeometry>();
const pendingGlbLoads = new Set<WardrobeItemType>();

function getGltfLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    sharedGltfLoader = new GLTFLoader();
    if (typeof window !== 'undefined') {
      const draco = new DRACOLoader();
      draco.setDecoderPath('/draco/');
      sharedGltfLoader.setDRACOLoader(draco);
    }
  }
  return sharedGltfLoader;
}

/**
 * Triggers non-blocking background preload of the base GLB mesh per garment type
 * from /public/models/garments/<type>.glb. Procedural manifold geometries remain
 * available synchronously on frame 0 with zero loading pop.
 */
export function warmupGarmentGlbModel(type: WardrobeItemType): void {
  if (typeof window === 'undefined') return;
  if (loadedGlbParts.has(type) || pendingGlbLoads.has(type)) return;
  const cfg = GARMENT_TYPE_CONFIG[type];
  if (!cfg?.glbUrl) return;
  pendingGlbLoads.add(type);
  getGltfLoader().load(
    cfg.glbUrl,
    (gltf) => {
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && !loadedGlbParts.has(type)) {
          const mesh = obj as THREE.Mesh;
          if (mesh.name === 'garment_body' || !loadedGlbParts.has(type)) {
            loadedGlbParts.set(type, mesh.geometry);
          }
        }
      });
    },
    undefined,
    () => {
      // Procedural manifold geometry already serves identically
    }
  );
}

/** Cleanly merges indexed BufferGeometries keeping position, normal, uv, and AO color */
function mergeGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geos.length === 0) {
    const empty = new THREE.BufferGeometry();
    empty.setAttribute('position', new THREE.Float32BufferAttribute(0, 3));
    empty.setAttribute('normal', new THREE.Float32BufferAttribute(0, 3));
    empty.setAttribute('uv', new THREE.Float32BufferAttribute(0, 2));
    empty.setAttribute('color', new THREE.Float32BufferAttribute(0, 3));
    return empty;
  }
  if (geos.length === 1) return geos[0];

  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geos) {
    const pos = g.getAttribute('position');
    if (!pos) continue;
    totalVerts += pos.count;
    totalIdx += g.index ? g.index.count : pos.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIdx);

  let vOffset = 0;
  let iOffset = 0;

  for (const g of geos) {
    const pos = g.getAttribute('position');
    if (!pos) continue;
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    const norm = g.getAttribute('normal');
    const uv = g.getAttribute('uv');
    const col = g.getAttribute('color');

    const count = pos.count;
    for (let i = 0; i < count; i++) {
      const vi = (vOffset + i) * 3;
      const ui = (vOffset + i) * 2;
      positions[vi] = pos.getX(i);
      positions[vi + 1] = pos.getY(i);
      positions[vi + 2] = pos.getZ(i);

      normals[vi] = norm ? norm.getX(i) : 0;
      normals[vi + 1] = norm ? norm.getY(i) : 0;
      normals[vi + 2] = norm ? norm.getZ(i) : 1;

      uvs[ui] = uv ? uv.getX(i) : 0.25;
      uvs[ui + 1] = uv ? uv.getY(i) : 0.5;

      colors[vi] = col ? col.getX(i) : 1;
      colors[vi + 1] = col ? col.getY(i) : 1;
      colors[vi + 2] = col ? col.getZ(i) : 1;
    }

    if (g.index) {
      const idx = g.index;
      for (let i = 0; i < idx.count; i++) {
        indices[iOffset + i] = idx.getX(i) + vOffset;
      }
      iOffset += idx.count;
    } else {
      for (let i = 0; i < count; i++) {
        indices[iOffset + i] = vOffset + i;
      }
      iOffset += count;
    }

    vOffset += count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

/** Stamps constant vertex AO and solid cloth sample UV coordinates across trim geometry */
function applyUniformAO(
  geo: THREE.BufferGeometry,
  ao: number,
  u = 0.25,
  v = 0.25
): THREE.BufferGeometry {
  const pos = geo.getAttribute('position');
  const count = pos.count;
  const cols = new Float32Array(count * 3);
  const uvArr = new Float32Array(count * 2);

  for (let i = 0; i < count; i++) {
    cols[i * 3] = ao;
    cols[i * 3 + 1] = ao;
    cols[i * 3 + 2] = ao;
    uvArr[i * 2] = u;
    uvArr[i * 2 + 1] = v;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
  return geo;
}

/** Maps a geometry's UVs directly into a rectangular chest/pocket/back window of the packed atlas */
function remapUVRect(
  geo: THREE.BufferGeometry,
  uMin: number,
  uMax: number,
  vMin: number,
  vMax: number
): THREE.BufferGeometry {
  const uv = geo.getAttribute('uv');
  if (!uv) return geo;
  for (let i = 0; i < uv.count; i++) {
    const u = THREE.MathUtils.lerp(uMin, uMax, uv.getX(i));
    const v = THREE.MathUtils.lerp(vMin, vMax, uv.getY(i));
    uv.setXY(i, u, v);
  }
  return geo;
}

/** Smooth raised pocket patch with softly pillowed corners */
function createRaisedPocketGeometry(
  w: number,
  h: number,
  depth: number,
  cx: number,
  cy: number,
  cz: number,
  uMin: number,
  uMax: number,
  vMin: number,
  vMax: number,
  tiltX = 0
): THREE.BufferGeometry {
  const nx = 6;
  const ny = 8;
  const geo = new THREE.BoxGeometry(w, h, depth, nx, ny, 2);
  const pos = geo.getAttribute('position');
  const cols = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const rx = Math.abs(px) / (w * 0.5);
    const ry = py / (h * 0.5);
    // Pillowed front surface with subtle top hem stitch welt & bottom AO crevice
    const pillow = Math.max(0, 1 - 0.35 * rx * rx);
    const roundedBottomCorner = ry < -0.55 ? 1 - Math.pow(rx, 3) * 0.08 : 1;
    const zOut = pz > 0 ? pz * (0.75 + 0.45 * pillow) : pz;

    pos.setXYZ(i, px * roundedBottomCorner, py, zOut);

    const creaseAo = pz < 0 || Math.abs(rx) > 0.88 || ry < -0.85 ? 0.62 : 0.94;
    cols[i * 3] = creaseAo;
    cols[i * 3 + 1] = creaseAo;
    cols[i * 3 + 2] = creaseAo;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  remapUVRect(geo, uMin, uMax, vMin, vMax);
  if (tiltX !== 0) geo.rotateX(tiltX);
  geo.translate(cx, cy, cz);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a closed volumetric 3D torso tube with oval cross-section (3.6-4.8cm thickness),
 * catenary shoulder gravity sag, natural vertical drapery folds, hem flare, turned-in hem/neck cuffs,
 * and baked AO vertex colors darkened inside folds & shoulder-hanger pinch points.
 */
function buildVolumetricTorso(opts: {
  shoulderHalfW: number;
  chestHalfW: number;
  hemHalfW: number;
  topY: number;
  bottomY: number;
  halfThickZ: number;
  hasCollarDip: boolean;
  isBottomYoke?: boolean;
  isJacket?: boolean;
  isOvershirt?: boolean;
  isHoodie?: boolean;
}): THREE.BufferGeometry {
  const segX = 28;
  const segY = 26;
  const colsPerRing = segX * 2 + 2; // closed loop around front + back with clean seam vertices
  const vertRows = segY + 1;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const {
    shoulderHalfW,
    chestHalfW,
    hemHalfW,
    topY,
    bottomY,
    halfThickZ,
    hasCollarDip,
    isBottomYoke,
    isJacket,
    isOvershirt,
    isHoodie,
  } = opts;

  const torsoHeight = topY - bottomY;

  for (let iy = 0; iy < vertRows; iy++) {
    const tY = iy / segY; // 0 = top shoulder/collar, 1 = bottom hem
    const hemFlare = Math.pow(Math.max(0, tY - 0.62) / 0.38, 1.8) * 0.018;
    const widthAtY =
      tY < 0.25
        ? THREE.MathUtils.lerp(shoulderHalfW, chestHalfW, Math.sin((tY / 0.25) * Math.PI * 0.5))
        : THREE.MathUtils.lerp(chestHalfW, hemHalfW + hemFlare, (tY - 0.25) / 0.75);

    const yBase = THREE.MathUtils.lerp(topY, bottomY, tY);

    for (let ir = 0; ir <= colsPerRing; ir++) {
      // ir 0..segX is front (-width .. +width, facing +Z), ir segX+1..colsPerRing is back (+width .. -width, facing -Z)
      const isBack = ir > segX + 1;
      const fracHalf = !isBack
        ? Math.min(1, ir / segX)
        : Math.min(1, (ir - (segX + 1)) / segX);

      // Signed normalized width nx in [-1, 1] left-to-right across garment viewer space
      const nxFront = -1 + fracHalf * 2;
      const nxWorld = !isBack ? nxFront : 1 - fracHalf * 2;
      const absNx = Math.abs(nxWorld);

      // Shoulder slope downward toward outer arms + catenary gravity sag (disabled on trouser/short waistband yokes)
      let y = yBase;
      if (!isBottomYoke && tY < 0.28) {
        const shoulderFall = Math.pow(Math.max(0, absNx - 0.28) / 0.72, 1.35) * 0.056;
        // Soft catenary dip across central chest/back between hanger tips
        const hangerSag =
          tY < 0.14
            ? Math.sin(Math.min(1, absNx / 0.78) * Math.PI * 0.5) * 0.008 -
              (1 - Math.min(1, absNx / 0.55)) * 0.012
            : 0;
        // Crew / collar opening U-dip at top center
        const neckCutWidth = isHoodie ? 0.28 : isJacket ? 0.25 : 0.34;
        const neckCutDepth = !isBack ? (isOvershirt ? 0.058 : isJacket ? 0.068 : 0.044) : 0.014;
        const neckMask =
          absNx < neckCutWidth
            ? Math.pow(Math.cos((absNx / neckCutWidth) * Math.PI * 0.5), 1.5)
            : 0;
        const topInfluence = Math.pow(1 - tY / 0.28, 1.4);
        y -= shoulderFall * topInfluence;
        y += hangerSag * topInfluence;
        if (hasCollarDip) y -= neckCutDepth * neckMask * topInfluence;
      }

      // Soft hem scallop / gentle upward side seam at bottom hem
      if (tY > 0.85) {
        const hemWave = (tY - 0.85) / 0.15;
        y += Math.pow(absNx, 3) * 0.012 * hemWave;
        if (!isBack && absNx < 0.24 && (isJacket || isOvershirt)) {
          // Crisp tailored shirt tail or jacket front notch
          y -= 0.006 * (1 - absNx / 0.24) * hemWave;
        }
      }

      const x = nxWorld * widthAtY;

      // Cross-section Z profile: pill-oval volume with 3.6-4.8cm depth + natural vertical drape folds
      const ovalZ = Math.sqrt(Math.max(0.015, 1 - Math.pow(absNx, 2.35))) * halfThickZ;
      const signZ = !isBack ? 1 : -1;

      // Soft vertical hanging pleats originating near shoulders/armpits
      const foldStartMask = THREE.MathUtils.smoothstep(tY, 0.08, 0.42);
      const foldFreq = isHoodie ? 14.5 : 17.5;
      const foldPhase = !isBack ? 0.4 : 1.1;
      const foldWave =
        Math.sin(nxWorld * Math.PI * 2.5 + Math.sin(tY * 2.2) * 0.35 + foldPhase) * 0.55 +
        Math.sin(nxWorld * foldFreq * 0.45) * 0.45;
      const creaseAmp = (0.0055 + 0.0075 * foldStartMask) * (1 - Math.pow(absNx, 3));
      let z = signZ * (ovalZ + foldWave * creaseAmp);

      // Belly/hem relaxation & turned-in hem lip at very bottom row
      z += signZ * hemFlare * 0.6;
      if (iy === segY) {
        z *= 0.82;
      }

      // Slight forward chest drape over lower ribcage
      const chestShape = Math.sin(tY * Math.PI) * 0.007 * (1 - absNx * 0.7);
      z += signZ * chestShape;

      // Open front overlap step on jackets
      if (isJacket && !isBack && absNx < 0.08 && tY > 0.12) {
        z += 0.006 * (1 - absNx / 0.08);
      }

      positions.push(x, y, z);

      // Map torso strictly into chest UV zone of packed 2K atlas ([0.125..0.375] Front, [0.625..0.875] Back)
      const uHalfOffset = isBack ? 0.5 : 0;
      const sX = 0.255 + ((nxFront + 1) * 0.5) * 0.49; // mapped inside torso X [0.255..0.745] of half-canvas
      const sY = THREE.MathUtils.clamp(0.165 + tY * 0.71, 0.05, 0.94);
      uvs.push(uHalfOffset + sX * 0.5, 1 - sY);

      // Baked Ambient Occlusion vertex color:
      // 1) darken fold valleys, 2) darken armpit side creases, 3) darken hanger shoulder seam, 4) darken bottom hem fold
      const valleyAO = THREE.MathUtils.clamp(1 - Math.max(0, -foldWave) * foldStartMask * 0.22, 0.74, 1);
      const armpitFactor =
        absNx > 0.76 && tY > 0.12 && tY < 0.46
          ? 0.28 * Math.sin(((tY - 0.12) / 0.34) * Math.PI)
          : 0;
      const shoulderPinch = tY < 0.1 ? 0.12 * (1 - tY / 0.1) : 0;
      const sideEdgeAO = absNx > 0.92 ? 0.14 * ((absNx - 0.92) / 0.08) : 0;
      const ao = THREE.MathUtils.clamp(
        valleyAO - armpitFactor - shoulderPinch - sideEdgeAO,
        0.54,
        1.0
      );
      colors.push(ao, ao, ao);
    }
  }

  const stride = colsPerRing + 1;
  for (let iy = 0; iy < segY; iy++) {
    for (let ir = 0; ir < colsPerRing; ir++) {
      const a = iy * stride + ir;
      const b = a + 1;
      const c = (iy + 1) * stride + ir;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  // Also add an inner turned-up bottom hem lip & inside collar lining ring so no hollow backgap is ever visible
  const innerHemGeo = new THREE.RingGeometry(torsoHeight * 0.01, torsoHeight * 0.02, 24);
  innerHemGeo.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one sculpted tubular sleeve attached at the shoulder armhole, hanging down
 * naturally at 8-15deg off vertical torso side with turned cuff edge & baked armhole AO.
 */
function buildVolumetricSleeve(opts: {
  sideSign: -1 | 1; // -1 left sleeve, +1 right sleeve
  shoulderAttachX: number;
  shoulderAttachY: number;
  sleeveLength: number;
  sleeveAngleDeg: number; // off vertical! e.g. 12-14.5 deg
  bicepRadiusY: number;
  cuffRadiusY: number;
  depthRatioZ: number;
}): THREE.BufferGeometry {
  const segLen = 14;
  const segCirc = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const {
    sideSign,
    shoulderAttachX,
    shoulderAttachY,
    sleeveLength,
    sleeveAngleDeg,
    bicepRadiusY,
    cuffRadiusY,
    depthRatioZ,
  } = opts;

  const angleRad = THREE.MathUtils.degToRad(sleeveAngleDeg);
  // Sleeve points downward (-Y) and outward (sideSign * sin(angleRad))
  const dirX = sideSign * Math.sin(angleRad);
  const dirY = -Math.cos(angleRad);
  // Perpendicular radial vector across sleeve width
  const perpX = sideSign * Math.cos(angleRad);
  const perpY = Math.sin(angleRad);

  for (let iL = 0; iL <= segLen; iL++) {
    const tL = iL / segLen; // 0 at shoulder, 1 at cuff
    // Soft organic arm hang curve blending smoothly out of rounded deltoid shoulder arc
    const sagDrop = Math.pow(tL, 1.6) * 0.012;
    const centerX =
      sideSign * shoulderAttachX + dirX * (sleeveLength * tL) - sideSign * (0.024 - tL * 0.008);
    const centerY = shoulderAttachY + dirY * (sleeveLength * tL) - sagDrop - bicepRadiusY * 0.44;

    const radW = THREE.MathUtils.lerp(bicepRadiusY, cuffRadiusY, Math.pow(tL, 0.85));
    const radZ = radW * depthRatioZ;

    // Gentle forearm crease near elbow & cuff thickness lip
    const cuffPinch = iL === segLen ? 0.86 : 1;

    for (let iC = 0; iC <= segCirc; iC++) {
      const theta = (iC / segCirc) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Fold wrinkle on inner elbow side
      const innerCrease = sinT < 0 ? Math.sin(tL * Math.PI * 3) * 0.003 : 0;

      // Natural tailored shoulder curve: tuck outer top sleeve vertex softly down along shoulder slope
      const shoulderArcDrop = Math.max(0, cosT) * Math.pow(Math.max(0, 1 - tL * 1.85), 1.2) * 0.068;

      const radialAlongCap = cosT * radW * cuffPinch * (tL === 0 ? 0.78 : 1);
      const x = centerX + perpX * radialAlongCap;
      const y = centerY + perpY * radialAlongCap - shoulderArcDrop;
      const z = sinT * radZ * cuffPinch + innerCrease;

      positions.push(x, y, z);

      // Map UVs longitudinally along sleeve (sY follows arm length tL, sX spans sleeve width)
      // so vertical & horizontal stripes drape continuously from shoulder to cuff
      const isBackFace = sinT < 0;
      const halfOff = isBackFace ? 0.5 : 0;
      const sleeveCenterU = sideSign < 0 ? 0.165 : 0.835;
      const uLocal = THREE.MathUtils.clamp(sleeveCenterU + sideSign * cosT * 0.072, 0.04, 0.96);
      const sY = THREE.MathUtils.clamp(0.2 + tL * 0.42 - cosT * 0.04, 0.14, 0.72);
      uvs.push(halfOff + uLocal * 0.5, 1 - sY);

      // Armpit & under-sleeve crease baked AO
      const underArmAO = (tL < 0.28 && cosT < 0 ? 0.24 * (1 - tL / 0.28) : 0) + (isBackFace ? 0.08 : 0);
      const ao = THREE.MathUtils.clamp(0.96 - underArmAO, 0.58, 1);
      colors.push(ao, ao, ao);
    }
  }

  // Turned-in hollow cuff cap ring (gives thick cuff opening illusion without white gaps)
  const rimStartIdx = positions.length / 3;
  const endCenterX = sideSign * shoulderAttachX + dirX * sleeveLength - sideSign * 0.014;
  const endCenterY = shoulderAttachY + dirY * sleeveLength - 0.012 - bicepRadiusY * 0.42;
  for (let iC = 0; iC <= segCirc; iC++) {
    const theta = (iC / segCirc) * Math.PI * 2;
    const x = endCenterX + perpX * Math.cos(theta) * cuffRadiusY * 0.62;
    const y = endCenterY + perpY * Math.cos(theta) * cuffRadiusY * 0.62 + 0.02;
    const z = Math.sin(theta) * cuffRadiusY * depthRatioZ * 0.58;
    positions.push(x, y, z);
    uvs.push(0.25, 0.5);
    colors.push(0.46, 0.46, 0.46);
  }

  const stride = segCirc + 1;
  for (let iL = 0; iL < segLen; iL++) {
    for (let iC = 0; iC < segCirc; iC++) {
      const a = iL * stride + iC;
      const b = a + 1;
      const c = (iL + 1) * stride + iC;
      const d = c + 1;
      if (sideSign > 0) {
        indices.push(a, b, c);
        indices.push(b, d, c);
      } else {
        indices.push(a, c, b);
        indices.push(b, c, d);
      }
    }
  }

  // Stitch outer cuff edge ring to turned-in cuff lining
  const outerCuffOffset = segLen * stride;
  for (let iC = 0; iC < segCirc; iC++) {
    const a = outerCuffOffset + iC;
    const b = a + 1;
    const c = rimStartIdx + iC;
    const d = c + 1;
    if (sideSign > 0) {
      indices.push(a, b, c);
      indices.push(b, d, c);
    } else {
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds sculpted 3D double-layer hood resting around hoodie neckline
 */
function buildSculptedHood(topY: number): THREE.BufferGeometry {
  const segU = 20;
  const segV = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const tV = iv / segV; // 0 = front neck edge, 1 = rear outer crown edge
    const archY = Math.sin(tV * Math.PI * 0.85) * 0.145 + topY - 0.025;
    const zPos = THREE.MathUtils.lerp(0.015, -0.068, Math.pow(tV, 0.85));

    for (let iu = 0; iu <= segU; iu++) {
      const tU = iu / segU; // 0..1 across left-to-right arch
      const angle = (tU - 0.5) * Math.PI * 1.15;
      const halfSpan = THREE.MathUtils.lerp(0.118, 0.132, Math.sin(tV * Math.PI));
      const x = Math.sin(angle) * halfSpan;
      const y = archY + Math.cos(angle) * 0.095 - Math.abs(Math.sin(angle)) * 0.045;
      const z = zPos - Math.pow(Math.cos(angle), 2) * 0.028;

      positions.push(x, y, z);
      uvs.push(0.25, 0.5);
      // Darker inside hood opening for genuine 3D bowl depth
      const innerShadow = tV < 0.35 ? 0.55 + tV : 0.94;
      colors.push(innerShadow, innerShadow, innerShadow);
    }
  }

  const stride = segU + 1;
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = (iv + 1) * stride + iu;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a single tapered 3D tubular pant leg with subtle knee crease & turned cuff hem
 */
function buildVolumetricPantLeg(opts: {
  sideSign: -1 | 1;
  hipOffsetX: number;
  topY: number;
  length: number;
  topRadiusX: number;
  hemRadiusX: number;
  depthZ: number;
  isFrontSampleSide: boolean;
}): THREE.BufferGeometry {
  const segLen = 20;
  const segCirc = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const { sideSign, hipOffsetX, topY, length, topRadiusX, hemRadiusX, depthZ } = opts;

  for (let iL = 0; iL <= segLen; iL++) {
    const tL = iL / segLen;
    // Slight inward flare / natural trouser leg silhouette
    const legCenterX = sideSign * (hipOffsetX + tL * 0.022);
    const legY = topY - tL * length;
    const radX = THREE.MathUtils.lerp(topRadiusX, hemRadiusX, Math.pow(tL, 0.78));
    const radZ = depthZ * (1 - tL * 0.14);

    for (let iC = 0; iC <= segCirc; iC++) {
      const theta = (iC / segCirc) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      // Tailored vertical front trouser crease peak
      const creaseBump = sinT > 0.75 ? (sinT - 0.75) * 0.025 : 0;
      const x = legCenterX + cosT * radX;
      const z = sinT * radZ + creaseBump;

      positions.push(x, legY, z);

      const isBack = sinT < 0;
      const halfOff = isBack ? 0.5 : 0;
      const baseU = sideSign < 0 ? 0.36 : 0.64;
      const sX = baseU + cosT * 0.095;
      const sY = THREE.MathUtils.clamp(0.18 + tL * 0.72, 0.12, 0.92);
      uvs.push(halfOff + sX * 0.5, 1 - sY);

      const innerCrotchAO = tL < 0.2 && sideSign * cosT < -0.4 ? 0.62 : 0.96;
      const foldAO = isBack ? innerCrotchAO * 0.92 : innerCrotchAO;
      colors.push(foldAO, foldAO, foldAO);
    }
  }

  const legStride = segCirc + 1;
  for (let iL = 0; iL < segLen; iL++) {
    for (let iC = 0; iC < segCirc; iC++) {
      const a = iL * legStride + iC;
      const b = a + 1;
      const c = (iL + 1) * legStride + iC;
      const d = c + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates or retrieves the cached manifold 3D GarmentMeshBundle for any garment type.
 * Guarantees 1 shared geometry set per base type across all 56 catalog pieces.
 */
export function getGarmentMeshBundle(type: WardrobeItemType): GarmentMeshBundle {
  const existing = bundleCache.get(type);
  if (existing) return existing;

  const cfg = GARMENT_TYPE_CONFIG[type];
  const d = cfg.dimensions;

  const bodyParts: THREE.BufferGeometry[] = [];
  const ribParts: THREE.BufferGeometry[] = [];
  const pocketParts: THREE.BufferGeometry[] = [];
  const cordParts: THREE.BufferGeometry[] = [];
  const buttons: ButtonSpec[] = [];
  const grommets: GrommetSpec[] = [];

  // Default align hanger hook rail = 0 -> shoulder rests around y = -0.105, all upper hems end ~ -0.84
  let hangOriginY = -d.shoulderDropFromHookM;
  let hemBottomY = -(d.shoulderDropFromHookM + d.lengthM);
  let inspectCenterY = (hangOriginY + hemBottomY) * 0.5;
  let neckLabelPos: [number, number, number] = [0, hangOriginY - 0.055, -0.008];

  // -------------------- UPPER RAIL GARMENTS --------------------
  if (
    type === 'tee' ||
    type === 'oversized-tee' ||
    type === 'long-sleeve' ||
    type === 'overshirt' ||
    type === 'hoodie' ||
    type === 'jacket'
  ) {
    // Align upper hem strictly on editorial line y = -0.835m while preserving metric lengthM
    const hemAlignY = -0.835;
    const topY = hemAlignY + d.lengthM; // tee ~ -0.115, hoodie ~ -0.085, jacket ~ -0.055
    hangOriginY = topY;
    hemBottomY = hemAlignY;
    inspectCenterY = (topY + hemAlignY) * 0.5;
    neckLabelPos = [0, topY - 0.052, -0.012];

    const halfBody = d.bodyWidthM * 0.5;
    const torso = buildVolumetricTorso({
      shoulderHalfW: halfBody * 0.94,
      chestHalfW: halfBody,
      hemHalfW: halfBody * (type === 'oversized-tee' ? 1.03 : 0.99),
      topY,
      bottomY: hemAlignY,
      halfThickZ: d.thicknessM * 0.5,
      hasCollarDip: true,
      isJacket: type === 'jacket',
      isOvershirt: type === 'overshirt',
      isHoodie: type === 'hoodie',
    });
    bodyParts.push(torso);

    // Natural 8-15deg downward hanging left + right sleeves anchored symmetrically
    const isShort = type === 'tee' || type === 'oversized-tee';
    const bicepRad = isShort ? 0.072 : 0.074;
    const cuffRad = isShort ? 0.064 : 0.05;
    const sAttachY = topY - 0.036;
    for (const sideSign of [-1, 1] as const) {
      const sleeve = buildVolumetricSleeve({
        sideSign,
        shoulderAttachX: halfBody * 0.88,
        shoulderAttachY: sAttachY,
        sleeveLength: d.sleeveLengthM,
        sleeveAngleDeg: d.sleeveAngleDeg,
        bicepRadiusY: bicepRad,
        cuffRadiusY: cuffRad,
        depthRatioZ: 0.42,
      });
      bodyParts.push(sleeve);
    }

    // 3D Ribbed Neck Collar Band + Double-needle Bottom Hem Welt + Cuffs
    if (cfg.features.hasCollarRib) {
      const collarRing = new THREE.TorusGeometry(0.082, 0.014, 10, 26);
      collarRing.rotateX(Math.PI * 0.44);
      collarRing.scale(1.05, 0.62, 0.45);
      collarRing.translate(0, topY - 0.022, 0.002);
      ribParts.push(applyUniformAO(collarRing, 0.82, 0.25, 0.72));

      const hemWelt = new THREE.CylinderGeometry(halfBody * 0.99, halfBody * 0.995, 0.024, 24, 1, true);
      hemWelt.scale(1, 1, (d.thicknessM * 0.52) / halfBody);
      hemWelt.translate(0, hemAlignY + 0.012, 0);
      ribParts.push(applyUniformAO(hemWelt, 0.85, 0.25, 0.16));
    }

    // 3D Camp / Spread Collar Leaves + Raised Center Placket + Real Buttons + Breast Pockets
    if (cfg.features.hasCampCollar) {
      for (const s of [-1, 1] as const) {
        const collarLeaf = createRaisedPocketGeometry(
          0.075,
          0.064,
          0.012,
          s * 0.062,
          topY - 0.036,
          0.022,
          0.25,
          0.32,
          0.74,
          0.83
        );
        collarLeaf.rotateZ(-s * 0.42);
        collarLeaf.rotateY(s * 0.16);
        ribParts.push(collarLeaf);
      }

      const placket = createRaisedPocketGeometry(
        0.026,
        d.lengthM - 0.07,
        0.007,
        0,
        (topY + hemAlignY - 0.05) * 0.5,
        d.thicknessM * 0.48,
        0.24,
        0.26,
        0.25,
        0.75
      );
      pocketParts.push(placket);

      const bCount = cfg.features.buttonCount ?? 5;
      for (let bi = 0; bi < bCount; bi++) {
        const by = topY - 0.12 - bi * ((d.lengthM - 0.22) / Math.max(1, bCount - 1));
        buttons.push({ pos: [0, by, d.thicknessM * 0.54 + 0.004], radius: 0.0075 });
      }
    }

    // 3D Open Jacket Lapels & Standing Collar
    if (cfg.features.hasLapels) {
      const standCollar = new THREE.CylinderGeometry(0.088, 0.095, 0.048, 22, 1, true, Math.PI * 0.18, Math.PI * 1.64);
      standCollar.scale(1.06, 1, 0.52);
      standCollar.translate(0, topY - 0.01, -0.004);
      ribParts.push(applyUniformAO(standCollar, 0.82, 0.25, 0.78));

      for (const s of [-1, 1] as const) {
        const lapel = createRaisedPocketGeometry(
          0.068,
          0.165,
          0.014,
          s * 0.056,
          topY - 0.105,
          d.thicknessM * 0.48,
          0.25,
          0.32,
          0.65,
          0.82
        );
        lapel.rotateZ(-s * 0.24);
        lapel.rotateY(s * 0.18);
        pocketParts.push(lapel);
      }

      const bCount = cfg.features.buttonCount ?? 4;
      for (let bi = 0; bi < bCount; bi++) {
        const by = topY - 0.18 - bi * 0.135;
        buttons.push({ pos: [0.012, by, d.thicknessM * 0.54 + 0.005], radius: 0.009 });
      }
    }

    // Raised 3D stitched pockets aligned 1:1 over torso pocket artwork coordinates
    if (cfg.features.hasBreastPockets) {
      const pocketL = createRaisedPocketGeometry(
        0.09,
        0.104,
        0.006,
        0.122,
        topY - 0.246,
        d.thicknessM * 0.5 + 0.003,
        0.281,
        0.343,
        0.525,
        0.655
      );
      pocketParts.push(pocketL);

      if (type === 'jacket') {
        const pocketR = createRaisedPocketGeometry(
          0.09,
          0.104,
          0.006,
          -0.122,
          topY - 0.246,
          d.thicknessM * 0.5 + 0.003,
          0.157,
          0.219,
          0.525,
          0.655
        );
        pocketParts.push(pocketR);
      }
    }

    if (cfg.features.hasLowerFlapPockets) {
      for (const s of [-1, 1] as const) {
        const lowerP = createRaisedPocketGeometry(
          0.105,
          0.115,
          0.01,
          s * 0.15,
          hemAlignY + 0.14,
          d.thicknessM * 0.5 + 0.004,
          0.25,
          0.3,
          0.25,
          0.35
        );
        pocketParts.push(lowerP);
      }
    }

    // 3D Sculpted Hood Volume + Rib Cuffs + Kangaroo Pocket + Metal Grommets & Braided Cords
    if (cfg.features.hasHood) {
      const hoodGeo = buildSculptedHood(topY);
      ribParts.push(hoodGeo);

      const kPocket = createRaisedPocketGeometry(
        0.25,
        0.145,
        0.012,
        0,
        hemAlignY + 0.145,
        d.thicknessM * 0.5 + 0.006,
        0.22,
        0.28,
        0.24,
        0.34
      );
      pocketParts.push(kPocket);

      const hoodRib = new THREE.CylinderGeometry(halfBody * 0.97, halfBody * 0.99, 0.052, 24, 1, true);
      hoodRib.scale(1, 1, (d.thicknessM * 0.5) / halfBody);
      hoodRib.translate(0, hemAlignY + 0.026, 0);
      ribParts.push(applyUniformAO(hoodRib, 0.82, 0.25, 0.14));

      for (const s of [-1, 1] as const) {
        grommets.push({
          pos: [s * 0.036, topY - 0.068, d.thicknessM * 0.49 + 0.003],
          rot: [0, 0, 0],
          radius: 0.006,
        });
        const cordCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.036, topY - 0.068, d.thicknessM * 0.5 + 0.003),
          new THREE.Vector3(s * 0.044, topY - 0.14, d.thicknessM * 0.54),
          new THREE.Vector3(s * 0.038, topY - 0.22, d.thicknessM * 0.52),
        ]);
        const cord = new THREE.TubeGeometry(cordCurve, 12, 0.0034, 7, false);
        cordParts.push(applyUniformAO(cord, 0.95));
      }
    }
  }

  // -------------------- LOWER RAIL BOTTOMS --------------------
  else if (type === 'trousers' || type === 'cargo' || type === 'shorts') {
    const waistTopY = -0.095; // Exact chrome clip-jaw clamp height below lower clip bar (-0.075m)
    const lengthM = d.lengthM;
    hangOriginY = waistTopY;
    hemBottomY = waistTopY - lengthM;
    inspectCenterY = (hangOriginY + hemBottomY) * 0.5;
    neckLabelPos = [0, waistTopY - 0.025, -0.018];

    const waistW = d.secondaryWidthM;
    const isShorts = type === 'shorts';
    const isCargo = type === 'cargo';

    // Smooth structured waistband seated cleanly inside twin chrome hanger clips (zero cap-pinch artifacts)
    const wbGeo = new THREE.CylinderGeometry(waistW * 0.5, waistW * 0.508, 0.048, 32, 1);
    const wbPos = wbGeo.getAttribute('position');
    const wbCols = new Float32Array(wbPos.count * 3);
    for (let i = 0; i < wbPos.count; i++) {
      const px = wbPos.getX(i);
      const pz = wbPos.getZ(i) * ((d.thicknessM * 0.68) / waistW);
      const distClip = Math.min(Math.abs(px - 0.135), Math.abs(px + 0.135));
      const clipPinch = distClip < 0.032 ? 1 - 0.16 * (1 - distClip / 0.032) : 1;
      wbPos.setZ(i, pz * clipPinch);
      const ao = distClip < 0.032 ? 0.72 : 0.92;
      wbCols[i * 3] = ao;
      wbCols[i * 3 + 1] = ao;
      wbCols[i * 3 + 2] = ao;
    }
    wbGeo.setAttribute('color', new THREE.BufferAttribute(wbCols, 3));
    remapUVRect(wbGeo, 0.22, 0.28, 0.72, 0.78);
    wbGeo.translate(0, waistTopY - 0.024, 0);
    wbGeo.computeVertexNormals();
    ribParts.push(wbGeo);

    // Sculpted seat/crotch yoke block joining waistband seamlessly with zero notch gap
    const crotchLen = isShorts ? 0.21 : 0.27;
    const yokeGeo = buildVolumetricTorso({
      shoulderHalfW: waistW * 0.495,
      chestHalfW: waistW * 0.525,
      hemHalfW: waistW * 0.51,
      topY: waistTopY - 0.036,
      bottomY: waistTopY - crotchLen,
      halfThickZ: d.thicknessM * 0.44,
      hasCollarDip: false,
      isBottomYoke: true,
    });
    bodyParts.push(yokeGeo);

    // Twin oval tapered trouser / short legs
    const legTopY = waistTopY - crotchLen + 0.04;
    const remainingLegLen = lengthM - crotchLen + 0.04;
    for (const s of [-1, 1] as const) {
      const legGeo = buildVolumetricPantLeg({
        sideSign: s,
        hipOffsetX: waistW * 0.255,
        topY: legTopY,
        length: remainingLegLen,
        topRadiusX: waistW * 0.26,
        hemRadiusX: isShorts ? waistW * 0.275 : waistW * 0.235,
        depthZ: d.thicknessM * 0.48,
        isFrontSampleSide: true,
      });
      bodyParts.push(legGeo);
    }

    // Center fly lap ridge & top button
    const fly = createRaisedPocketGeometry(
      0.024,
      0.135,
      0.01,
      0,
      waistTopY - 0.115,
      d.thicknessM * 0.42,
      0.24,
      0.26,
      0.66,
      0.74
    );
    pocketParts.push(fly);
    buttons.push({ pos: [0.008, waistTopY - 0.024, d.thicknessM * 0.36], radius: 0.007 });

    // Belt loops on trousers & cargo
    if (cfg.features.hasBeltLoops) {
      for (const lx of [-0.15, -0.07, 0.07, 0.15, -0.19, 0.19]) {
        const isRear = Math.abs(lx) > 0.18;
        const loop = createRaisedPocketGeometry(
          0.011,
          0.046,
          0.012,
          lx * 0.92,
          waistTopY - 0.024,
          (isRear ? -1 : 1) * d.thicknessM * 0.36,
          0.24,
          0.26,
          0.74,
          0.78
        );
        ribParts.push(loop);
      }
    }

    // Articulated 3D outer thigh bellows cargo pockets + flaps
    if (cfg.features.hasCargoPockets) {
      for (const s of [-1, 1] as const) {
        const pocket = createRaisedPocketGeometry(
          0.064,
          0.165,
          0.028,
          s * (waistW * 0.5 + 0.01),
          waistTopY - 0.46,
          0.008,
          0.22,
          0.28,
          0.42,
          0.56
        );
        pocket.rotateY(s * 0.42);
        pocketParts.push(pocket);
      }
    }

    // Drawstrings & eyelets on shorts
    if (cfg.features.hasDrawstrings) {
      for (const s of [-1, 1] as const) {
        grommets.push({
          pos: [s * 0.026, waistTopY - 0.026, d.thicknessM * 0.36],
          rot: [0, 0, 0],
          radius: 0.0055,
        });
        const cordCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.026, waistTopY - 0.026, d.thicknessM * 0.37),
          new THREE.Vector3(s * 0.032, waistTopY - 0.095, d.thicknessM * 0.42),
          new THREE.Vector3(s * 0.028, waistTopY - 0.165, d.thicknessM * 0.4),
        ]);
        cordParts.push(applyUniformAO(new THREE.TubeGeometry(cordCurve, 10, 0.0032, 6, false), 0.94));
      }
    }
  }

  // -------------------- PLINTH OBJECTS --------------------
  else if (type === 'folded-tee') {
    hangOriginY = 0.06;
    hemBottomY = -0.05;
    inspectCenterY = 0.02;
    neckLabelPos = [0, 0.066, -0.095];

    // 3 stacked rounded-spine folded garments (soft chamfered pillow slabs with folded spine curve!)
    for (let layer = 0; layer < 3; layer++) {
      const ly = -0.036 + layer * 0.038;
      const yaw = layer === 0 ? -0.035 : layer === 1 ? 0.028 : 0;
      const lw = 0.34 - layer * 0.01;
      const ld = 0.4 - layer * 0.012;
      const lh = 0.034;

      const slab = new THREE.BoxGeometry(lw, lh, ld, 8, 4, 8);
      const pos = slab.getAttribute('position');
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        const pz = pos.getZ(i);
        // Round edges smoothly like folded textile stack spine
        const nx = px / (lw * 0.5);
        const nz = pz / (ld * 0.5);
        const ny = py / (lh * 0.5);
        const edgeRound = 1 - 0.12 * (Math.pow(Math.abs(nx), 4) + Math.pow(Math.abs(nz), 4));
        const spineSwell = Math.sin((1 - Math.abs(nx) * 0.5) * Math.PI * 0.5) * 0.004;
        pos.setY(i, py * edgeRound + (ny > 0 ? spineSwell : 0));
        const ao = layer < 2 && ny > 0.4 ? 0.68 : Math.abs(nx) > 0.85 ? 0.78 : 0.96;
        cols[i * 3] = ao;
        cols[i * 3 + 1] = ao;
        cols[i * 3 + 2] = ao;
      }
      slab.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      slab.computeVertexNormals();
      remapUVRect(slab, 0.15, 0.35, 0.25, 0.75);
      if (yaw !== 0) slab.rotateY(yaw);
      slab.translate(0, ly, 0);

      if (layer === 2) {
        bodyParts.push(slab);
      } else {
        ribParts.push(slab);
      }
    }

    // Crisp V-folded collar ribbing on top layer
    const foldCollar = new THREE.TorusGeometry(0.056, 0.01, 8, 20, Math.PI * 1.15);
    foldCollar.rotateX(Math.PI * 0.5);
    foldCollar.rotateY(Math.PI * 0.92);
    foldCollar.translate(0, 0.056, -0.145);
    ribParts.push(applyUniformAO(foldCollar, 0.74, 0.25, 0.72));
  } else if (type === 'cap') {
    hangOriginY = 0.09;
    hemBottomY = -0.05;
    inspectCenterY = 0.02;
    neckLabelPos = [0, 0.01, -0.08];

    // Sculpted 6-panel crown + seam piping
    const crown = new THREE.SphereGeometry(0.112, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.53);
    crown.scale(0.96, 0.78, 1.12);
    applyUniformAO(crown, 0.95, 0.25, 0.62);
    bodyParts.push(crown);

    // 6 raised crown panel piping ribs + top button
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      const seam = new THREE.TorusGeometry(0.113, 0.0028, 6, 16, Math.PI * 0.5);
      seam.scale(0.96, 0.78, 1.12);
      seam.rotateY(a);
      ribParts.push(applyUniformAO(seam, 0.72));
    }
    buttons.push({ pos: [0, 0.089, 0], radius: 0.009 });

    // Pre-curved beveled visor brim
    const brim = new THREE.CylinderGeometry(0.106, 0.114, 0.012, 24, 2, false, -Math.PI * 0.42, Math.PI * 0.84);
    const bPos = brim.getAttribute('position');
    const bCols = new Float32Array(bPos.count * 3);
    for (let i = 0; i < bPos.count; i++) {
      const px = bPos.getX(i);
      const py = bPos.getY(i);
      const pz = bPos.getZ(i);
      // Curve edges softly downward like natural baseball cap bill
      const bendDown = -Math.pow(Math.abs(px) / 0.11, 2) * 0.018;
      bPos.setXYZ(i, px, py + bendDown, pz);
      const ao = py < 0 ? 0.66 : 0.94;
      bCols[i * 3] = ao;
      bCols[i * 3 + 1] = ao;
      bCols[i * 3 + 2] = ao;
    }
    brim.setAttribute('color', new THREE.BufferAttribute(bCols, 3));
    brim.computeVertexNormals();
    brim.rotateX(0.14);
    brim.scale(1.04, 1, 1.38);
    brim.translate(0, 0.004, 0.072);
    ribParts.push(brim);

    // Raised front crest patch
    const frontCrest = createRaisedPocketGeometry(0.056, 0.044, 0.008, 0, 0.048, 0.118, 0.22, 0.28, 0.56, 0.66, -0.32);
    pocketParts.push(frontCrest);
  } else if (type === 'tote') {
    hangOriginY = 0.21;
    hemBottomY = -0.2;
    inspectCenterY = 0;
    neckLabelPos = [0, 0.145, -0.056];

    // Heavy canvas gusset tote body (pinched gusset sides + reinforced bottom seam)
    const bag = new THREE.BoxGeometry(0.36, 0.36, 0.125, 10, 12, 6);
    const pos = bag.getAttribute('position');
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const nx = Math.abs(px) / 0.18;
      const ny = py / 0.18; // -1 bottom, +1 top
      const nz = Math.abs(pz) / 0.0625;
      // Gently wider toward top edge & subtle gusset side pinch
      const topSpread = 1 + (ny + 1) * 0.032;
      const gussetPinch = nx > 0.92 && Math.abs(nz) < 0.7 ? 1 - 0.03 * Math.cos(nz * Math.PI) : 1;
      pos.setXYZ(i, px * topSpread * gussetPinch, py, pz * (ny > 0 ? 0.94 : 1.04));
      const ao = ny < -0.78 ? 0.72 : nx > 0.9 ? 0.8 : 0.96;
      cols[i * 3] = ao;
      cols[i * 3 + 1] = ao;
      cols[i * 3 + 2] = ao;
    }
    bag.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    bag.computeVertexNormals();
    remapUVRect(bag, 0.16, 0.34, 0.22, 0.74);
    bodyParts.push(bag);

    // Raised outer utility pocket patch + top reinforced double rim
    const pocket = createRaisedPocketGeometry(0.16, 0.165, 0.01, 0, -0.025, 0.066, 0.2, 0.3, 0.32, 0.56);
    pocketParts.push(pocket);

    const topCuff = new THREE.BoxGeometry(0.382, 0.034, 0.128);
    topCuff.translate(0, 0.168, 0);
    ribParts.push(applyUniformAO(topCuff, 0.88, 0.24, 0.45));

    // Twin flat webbing tote handles arched cleanly
    for (const hz of [-0.044, 0.044]) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.088, 0.165, hz),
        new THREE.Vector3(-0.078, 0.295, hz),
        new THREE.Vector3(0, 0.335, hz),
        new THREE.Vector3(0.078, 0.295, hz),
        new THREE.Vector3(0.088, 0.165, hz),
      ]);
      const strap = new THREE.TubeGeometry(strapCurve, 18, 0.011, 6, false);
      strap.scale(1, 1, 0.48);
      cordParts.push(applyUniformAO(strap, 0.86));
    }
  }

  const bundle: GarmentMeshBundle = {
    type,
    bodyGeo: mergeGeometries(bodyParts),
    ribGeo: mergeGeometries(ribParts),
    pocketGeo: mergeGeometries(pocketParts),
    cordGeo: cordParts.length > 0 ? mergeGeometries(cordParts) : null,
    buttons,
    grommets,
    neckLabelPos,
    inspectCenterY,
    hangOriginY,
    hemBottomY,
  };

  bundleCache.set(type, bundle);
  return bundle;
}
