import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const sourceDir = path.join(rootDir, 'source-assets');
const publicSourceDir = path.join(rootDir, 'public', 'source-assets');
const manifestPath = path.join(rootDir, 'src', 'data', 'assetManifest.ts');

const VALID_EXT = new Set(['.png', '.webp', '.jpg', '.jpeg', '.avif']);

fs.mkdirSync(publicSourceDir, { recursive: true });

if (fs.existsSync(sourceDir)) {
  for (const file of fs.readdirSync(sourceDir)) {
    const ext = path.extname(file).toLowerCase();
    if (!VALID_EXT.has(ext)) continue;
    fs.copyFileSync(path.join(sourceDir, file), path.join(publicSourceDir, file));
  }
}

const files = fs
  .readdirSync(publicSourceDir)
  .filter((file) => VALID_EXT.has(path.extname(file).toLowerCase()))
  .map((file) => `/source-assets/${file}`)
  .sort();

const content = `// Auto-updated by \`node scripts/prepare-assets.mjs\`.
// Lists garment image files found under \`public/source-assets/\`.
// When empty, the Showroom automatically renders our hyper-detailed layered SVG Garment components.
export const AVAILABLE_SOURCE_ASSETS = new Set<string>(${JSON.stringify(files, null, 2)});
`;

fs.writeFileSync(manifestPath, content, 'utf8');
console.log(`Prepared ${files.length} garment image asset(s) in public/source-assets.`);
