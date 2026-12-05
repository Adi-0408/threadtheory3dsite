import { createServer } from 'vite';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));
const safeJson = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VITE_VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl = (process.env.SITE_URL ?? (productionHost ? `https://${productionHost}` : undefined))?.replace(/\/$/, '');
const template = await readFile('dist/index.html', 'utf8');
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });

try {
  const [{ WARDROBE_PRODUCTS }] = await Promise.all([
    server.ssrLoadModule('/src/data/wardrobe.ts'),
  ]);
  for (const product of WARDROBE_PRODUCTS) {
    const path = `/product/${encodeURIComponent(product.id)}/`;
    const image = product.images.front;
    const absoluteImage = siteUrl ? new URL(image, siteUrl).href : image;
    const description = product.description;
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description,
      image: absoluteImage,
      sku: product.sku,
      brand: { '@type': 'Brand', name: 'THREAD THEORY' },
      color: product.colorName,
    };
    const head = [
      '<meta property="og:type" content="product" />',
      `<meta property="og:title" content="${escapeHtml(product.name)} | THREAD THEORY®" />`,
      `<meta property="og:description" content="${escapeHtml(description)}" />`,
      `<meta property="og:image" content="${escapeHtml(absoluteImage)}" />`,
      `<meta property="og:url" content="${escapeHtml(siteUrl ? `${siteUrl}${path}` : path)}" />`,
      '<meta name="twitter:card" content="summary_large_image" />',
      siteUrl ? `<link rel="canonical" href="${escapeHtml(`${siteUrl}${path}`)}" />` : '',
      `<script type="application/ld+json">${safeJson(structuredData)}</script>`,
      '<style>.product-preview{font-family:Arial,sans-serif;max-width:1050px;margin:80px auto;padding:24px;color:#171715}.product-preview a{color:inherit}.product-preview img{max-width:380px;width:100%;height:440px;object-fit:contain}.product-preview h1{font-size:clamp(2rem,5vw,4rem);margin:16px 0}.product-preview p{line-height:1.6}</style>',
    ].join('\n');
    const content = `<article class="product-preview"><a href="/">← THREAD THEORY® showroom</a><div><img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)} front view" /></div><p>${escapeHtml(product.collection)}</p><h1>${escapeHtml(product.name)}</h1><p>${escapeHtml(description)}</p><p>${escapeHtml(product.fitNotes)}</p><p>Interactive showroom demo · ${escapeHtml(product.colorName)}</p></article>`;
    const html = template
      .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(product.name)} | THREAD THEORY®</title>`)
      .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${escapeHtml(description)}" />`)
      .replace('</head>', `${head}\n  </head>`)
      .replace('<div id="root"></div>', `<div id="root">${content}</div>`);
    const directory = join('dist', 'product', product.id);
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, 'index.html'), html);
  }
  if (siteUrl) {
    const locations = ['/', ...WARDROBE_PRODUCTS.map((product) => `/product/${encodeURIComponent(product.id)}/`)];
    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locations.map((path) => `  <url><loc>${escapeHtml(`${siteUrl}${path}`)}</loc></url>`).join('\n')}\n</urlset>\n`;
    await writeFile(join('dist', 'sitemap.xml'), sitemap);
    await writeFile(join('dist', 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
  }
  console.log(`Generated ${WARDROBE_PRODUCTS.length} product pages${siteUrl ? ` for ${siteUrl}` : ''}.`);
} finally {
  await server.close();
}
