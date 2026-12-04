import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildSync } from 'esbuild';

const ROOT = process.cwd();
const TEX_DIR = path.join(ROOT, 'public', 'wardrobe-textures');
const ATLAS_DIR = path.join(ROOT, 'public', 'wardrobe-atlases');
const ATLAS_1K_DIR = path.join(ATLAS_DIR, '1k');
const ATLAS_2K_DIR = path.join(ATLAS_DIR, '2k');
const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PW_CORE =
  process.env.PW_CORE ||
  'C:\\Users\\Vishwajit Bhosale\\.gemini\\antigravity\\brain\\ae501276-54c6-4cd8-8cc0-811ad429495f\\scratch\\pw-test\\node_modules\\playwright-core\\index.mjs';

fs.mkdirSync(TEX_DIR, { recursive: true });
fs.mkdirSync(ATLAS_1K_DIR, { recursive: true });
fs.mkdirSync(ATLAS_2K_DIR, { recursive: true });

for (const entry of fs.readdirSync(ATLAS_DIR)) {
  if (entry.endsWith('.webp')) {
    fs.unlinkSync(path.join(ATLAS_DIR, entry));
  }
}

const bundleDir = path.join(ROOT, 'node_modules', '.cache-bake');
fs.mkdirSync(bundleDir, { recursive: true });

buildSync({
  entryPoints: [path.join(ROOT, 'src', 'data', 'wardrobe.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: path.join(bundleDir, 'wardrobe.mjs'),
});

buildSync({
  entryPoints: [path.join(ROOT, 'src', 'components', 'wardrobe', 'proceduralSvg.ts')],
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  outfile: path.join(bundleDir, 'proceduralSvg.mjs'),
});

const { WARDROBE_ITEMS } = await import(pathToFileURL(path.join(bundleDir, 'wardrobe.mjs')).href);
const { renderClothPrintSvg, renderGarmentSvg } = await import(
  pathToFileURL(path.join(bundleDir, 'proceduralSvg.mjs')).href
);
const { chromium } = await import(pathToFileURL(PW_CORE).href);

function dataUrlToBuffer(dataUrl) {
  return Buffer.from(dataUrl.split(',')[1], 'base64');
}

async function main() {
  console.log(`Baking full-bleed 1K (1024x640) & 2K (2048x1280) PBR cloth atlases for ${WARDROBE_ITEMS.length} items...`);
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  try {
    const page = await browser.newPage({ viewport: { width: 2048, height: 1280 } });
    await page.setContent(`<!DOCTYPE html><html><body style="margin:0;background:transparent"></body></html>`);

    for (const item of WARDROBE_ITEMS) {
      const frontPath = path.join(TEX_DIR, `${item.id}-front.webp`);
      const backPath = path.join(TEX_DIR, `${item.id}-back.webp`);
      const atlas1kPath = path.join(ATLAS_1K_DIR, `${item.id}-atlas.webp`);
      const atlas2kPath = path.join(ATLAS_2K_DIR, `${item.id}-atlas.webp`);

      const isHero = [
        'nocturne-wing-tee',
        'bloodline-tee',
        'riviera-bowling-shirt',
        'willow-botanical-shirt',
        'verdant-stripe-shirt',
        'hanami-night-shirt',
      ].includes(item.id);

      let frontDataUri;
      let backDataUri;

      if (isHero && fs.existsSync(frontPath) && fs.existsSync(backPath)) {
        frontDataUri = `data:image/webp;base64,${fs.readFileSync(frontPath).toString('base64')}`;
        backDataUri = `data:image/webp;base64,${fs.readFileSync(backPath).toString('base64')}`;
      } else {
        const frontSvg = renderClothPrintSvg(item, 'front');
        const backSvg = renderClothPrintSvg(item, 'back');
        frontDataUri = `data:image/svg+xml;base64,${Buffer.from(frontSvg, 'utf8').toString('base64')}`;
        backDataUri = `data:image/svg+xml;base64,${Buffer.from(backSvg, 'utf8').toString('base64')}`;
      }

      const result = await page.evaluate(
        async ({ fSrc, bSrc, baseHex, isHeroItem, singleFrontSvg, singleBackSvg }) => {
          const loadImg = (src) =>
            new Promise((resolve, reject) => {
              const img = new Image();
              img.onload = () => resolve(img);
              img.onerror = (err) => reject(err);
              img.src = src;
            });

          const [fImg, bImg] = await Promise.all([loadImg(fSrc), loadImg(bSrc)]);

          // 2K packed full-bleed cloth + print atlas (2048x1280)
          const c2k = document.createElement('canvas');
          c2k.width = 2048;
          c2k.height = 1280;
          const ctx2k = c2k.getContext('2d');
          ctx2k.imageSmoothingEnabled = true;
          ctx2k.imageSmoothingQuality = 'high';

          // Solid base cloth fill so zero transparent halos exist anywhere on 3D volume UVs
          ctx2k.fillStyle = baseHex;
          ctx2k.fillRect(0, 0, 2048, 1280);
          ctx2k.drawImage(fImg, 0, 0, 1024, 1280);
          ctx2k.drawImage(bImg, 1024, 0, 1024, 1280);

          if (isHeroItem) {
            // Paint solid dyed cloth over legacy 2D upper-neck cutout hole so 3D collar/label remain crisp
            ctx2k.fillStyle = baseHex;
            ctx2k.beginPath();
            ctx2k.ellipse(512, 165, 118, 62, 0, 0, Math.PI * 2);
            ctx2k.fill();
            ctx2k.beginPath();
            ctx2k.ellipse(1536, 165, 118, 62, 0, 0, Math.PI * 2);
            ctx2k.fill();
          }

          const atlas2k = c2k.toDataURL('image/webp', 0.92);

          // 1K downsampled full-bleed packed atlas (1024x640) for mobile / <=4GB tier
          const c1k = document.createElement('canvas');
          c1k.width = 1024;
          c1k.height = 640;
          const ctx1k = c1k.getContext('2d');
          ctx1k.imageSmoothingEnabled = true;
          ctx1k.imageSmoothingQuality = 'high';
          ctx1k.drawImage(c2k, 0, 0, 1024, 640);
          const atlas1k = c1k.toDataURL('image/webp', 0.88);

          let singleFront = null;
          let singleBack = null;
          if (!isHeroItem && singleFrontSvg && singleBackSvg) {
            const [sfImg, sbImg] = await Promise.all([
              loadImg(`data:image/svg+xml;base64,${singleFrontSvg}`),
              loadImg(`data:image/svg+xml;base64,${singleBackSvg}`),
            ]);
            const c = document.createElement('canvas');
            c.width = 512;
            c.height = 640;
            const ctx = c.getContext('2d');
            ctx.clearRect(0, 0, 512, 640);
            ctx.drawImage(sfImg, 0, 0, 512, 640);
            singleFront = c.toDataURL('image/webp', 0.9);
            ctx.clearRect(0, 0, 512, 640);
            ctx.drawImage(sbImg, 0, 0, 512, 640);
            singleBack = c.toDataURL('image/webp', 0.9);
          }

          return { atlas1k, atlas2k, singleFront, singleBack };
        },
        {
          fSrc: frontDataUri,
          bSrc: backDataUri,
          baseHex: item.baseHex,
          isHeroItem: isHero,
          singleFrontSvg: !isHero ? Buffer.from(renderGarmentSvg(item, 'front'), 'utf8').toString('base64') : null,
          singleBackSvg: !isHero ? Buffer.from(renderGarmentSvg(item, 'back'), 'utf8').toString('base64') : null,
        }
      );

      fs.writeFileSync(atlas1kPath, dataUrlToBuffer(result.atlas1k));
      fs.writeFileSync(atlas2kPath, dataUrlToBuffer(result.atlas2k));
      if (result.singleFront && result.singleBack) {
        fs.writeFileSync(frontPath, dataUrlToBuffer(result.singleFront));
        fs.writeFileSync(backPath, dataUrlToBuffer(result.singleBack));
      }
    }

    console.log('Successfully generated all 56 1K + 2K full-bleed PBR WebP atlases!');
  } finally {
    fs.rmSync(bundleDir, { recursive: true, force: true });
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
