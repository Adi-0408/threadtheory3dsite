import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    constructor() {
      this.result = null;
      this.onloadend = null;
    }
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        this.onloadend?.();
      });
    }
  };
}

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'models', 'garments');
const DRACO_OUT = path.join(ROOT, 'public', 'draco');
const DRACO_SRC = path.join(ROOT, 'node_modules', 'three', 'examples', 'jsm', 'libs', 'draco', 'gltf');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(DRACO_OUT, { recursive: true });

// Copy local Draco decoder artifacts for offline DRACOLoader compatibility
for (const file of ['draco_decoder.js', 'draco_decoder.wasm', 'draco_wasm_wrapper.js']) {
  const src = path.join(DRACO_SRC, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(DRACO_OUT, file));
  }
}

const cacheDir = path.join(ROOT, 'node_modules', '.cache-bake-glb');
fs.mkdirSync(cacheDir, { recursive: true });

buildSync({
  entryPoints: [path.join(ROOT, 'src', 'components', 'wardrobe', 'garmentGeometry.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  external: ['three', 'three/*'],
  outfile: path.join(cacheDir, 'garmentGeometry.mjs'),
});

buildSync({
  entryPoints: [path.join(ROOT, 'src', 'config', 'garmentConfig.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: path.join(cacheDir, 'garmentConfig.mjs'),
});

const { getGarmentMeshBundle } = await import(
  pathToFileURL(path.join(cacheDir, 'garmentGeometry.mjs')).href
);
const { GARMENT_TYPE_CONFIG } = await import(
  pathToFileURL(path.join(cacheDir, 'garmentConfig.mjs')).href
);

const exporter = new GLTFExporter();

async function exportTypeGlb(type) {
  const bundle = getGarmentMeshBundle(type);
  const group = new THREE.Group();
  group.name = `garment_${type}`;

  const dummyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true });

  const bodyMesh = new THREE.Mesh(bundle.bodyGeo, dummyMat);
  bodyMesh.name = 'garment_body';
  group.add(bodyMesh);

  if (bundle.ribGeo.getAttribute('position')?.count > 0) {
    const ribMesh = new THREE.Mesh(bundle.ribGeo, dummyMat);
    ribMesh.name = 'garment_rib';
    group.add(ribMesh);
  }

  if (bundle.pocketGeo.getAttribute('position')?.count > 0) {
    const pocketMesh = new THREE.Mesh(bundle.pocketGeo, dummyMat);
    pocketMesh.name = 'garment_pockets';
    group.add(pocketMesh);
  }

  if (bundle.cordGeo && bundle.cordGeo.getAttribute('position')?.count > 0) {
    const cordMesh = new THREE.Mesh(bundle.cordGeo, dummyMat);
    cordMesh.name = 'garment_cords';
    group.add(cordMesh);
  }

  const glbBuffer = await exporter.parseAsync(group, { binary: true });
  const outPath = path.join(OUT_DIR, `${type}.glb`);
  fs.writeFileSync(outPath, Buffer.from(glbBuffer));
  return fs.statSync(outPath).size;
}

async function main() {
  const types = Object.keys(GARMENT_TYPE_CONFIG);
  let totalBytes = 0;
  for (const type of types) {
    const bytes = await exportTypeGlb(type);
    totalBytes += bytes;
    console.log(`Exported ${type}.glb (${Math.round(bytes / 1024)} KB)`);
  }
  console.log(`All ${types.length} base garment GLB models exported (${(totalBytes / 1024).toFixed(1)} KB total).`);
}

main()
  .finally(() => {
    fs.rmSync(cacheDir, { recursive: true, force: true });
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
