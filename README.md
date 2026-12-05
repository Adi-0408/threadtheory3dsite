# THREAD THEORY® — Interactive Fashion Showroom

An interactive luxury fashion showroom built with **React**, **Vite**, **TypeScript**, **Tailwind CSS**, **GSAP (ScrollTrigger)**, **Framer Motion**, and **Lenis**.

## Getting Started

### Prerequisites
- Node.js 18+ (verified on Node v26)
- npm 9+

### Install & Run Locally

```bash
npm install
npm run dev
```

Then open [http://127.0.0.1:5173](http://127.0.0.1:5173) in your browser.

### Production Build

```bash
npm run build
npm run preview
```

### Deploy on Vercel

Import this repository as a Vite project. Use `npm run build` as the build command and `dist` as the output directory. No environment variables are required for the local demo storefront.

The product page build uses Vercel's production URL when the system environment variables are exposed. You can set `SITE_URL` to override it (for example `https://your-domain.example`). Either value adds absolute canonical and image URLs plus a sitemap. The showroom is still a demo, so Product structured data does not claim live availability or purchasing.

---

## Features

- **Cinematic Opening Sequence**: Editorial Thread Theory splash with an animated monogram, wordmark, progress line, and lift transition into the showroom. Plays on the first visit in a browser, supports reduced motion, and can be skipped with the button or `Esc` and replayed from the footer.
- **Animated Collection**: Browse all 56 pieces through a capsule filtered showroom rail with spring transitions, garment rotation, quick add sizes, and direct product inspection. Search by name, colour, collection, or description and sort by price or name.
- **Shareable Product Pages**: Each garment has a `/product/<id>/` URL. The build generates 56 HTML pages with product-specific titles, descriptions, social preview tags, images, and Product structured data. Share buttons open the device share sheet or copy the link.
- **Fit Guidance**: Product views display fit notes beside size selection. The measurement chart is labelled as a general topwear reference while exact measurements are unavailable.
- **Deferred Collection Loading**: The collection module loads as visitors approach it; return visits skip the opening sequence.
- **Physics-Driven Interactive Clothing Rack**: Drag with mouse, swipe on touch, use horizontal/vertical trackpad wheel, Prev/Next buttons, or keyboard arrows (`←` / `→`). Garments hang from a brushed chrome rail and swing proportionally to velocity around their hanger hooks with clamped pendulum damping and rubber-band edge elasticity.
- **Hover Front-to-Back Rotation**: Hovering any hanging shirt smoothly turns it (and its hanger) around its vertical axis (`rotateY` with perspective), swapping cleanly to the back at the edge-on midpoint with responsive lighting and shadow.
- **Immersive Product Selection View**: Clicking a garment transitions the background theme, vignette, pattern overlay, and oversized tone-on-tone ghost wordmark while sliding in staggered editorial details, fabric specs, size selector (`XS–XL`), size guide modal, and mobile draggable bottom sheet.
- **Persistent Shopping Bag & Demo Checkout**: Stored locally via `localStorage` (`thread-theory-bag-v1`), accessible even while inspecting a product, with validated demo checkout (clearly labeled — no payment or stock reservation).
- **Editorial Story & Pinned Lookbook**: Smooth Lenis scrolling paired with GSAP ScrollTrigger parallax in *Our Story* and pinned horizontal clip-path reveals in *Lookbook*.

---

## Adding or Replacing Garments

All product data, themes, fabric notes, and image paths live in [`src/data/products.ts`](src/data/products.ts).

### Option 1: Replace SVG Garments with Studio Photography
By default, if no local images are registered, [`src/components/Garment.tsx`](src/components/Garment.tsx) renders layered, textured inline SVG garments (front and back) complete with collars, plackets, stitching, `feTurbulence` fabric texture, and custom graphics.

To use transparent-background PNG/WebP studio photos instead:

1. Place front and back transparent PNGs (recommended height `1600px`) inside `source-assets/` (or `public/source-assets/`) matching the paths in `src/data/products.ts`, for example:
   - `nocturne-wing-tee-front.png`
   - `nocturne-wing-tee-back.png`
   - `riviera-bowling-shirt-front.png`
   - `riviera-bowling-shirt-back.png`
2. Run the asset preparation script to sync files and update `src/data/assetManifest.ts`:
   ```bash
   node scripts/prepare-assets.mjs
   ```
3. Restart or refresh Vite — any detected file in `/source-assets` will automatically render in place of the SVG fallback (while any missing side continues falling back gracefully to SVG).

### Option 2: Add a New Shirt
Append a new entry to the `PRODUCTS` array in [`src/data/products.ts`](src/data/products.ts) with a unique `id`, `silhouette` (`'tee' | 'camp-shirt' | 'long-shirt'`), `theme`, `fabricDetails`, and `images` (`front` / `back`).

---

## 3D Wardrobe Corridor (`<WardrobeSection>`) Tunable Constants

All extended wardrobe pieces (`56` items across `01 NOCTURNE`, `02 CÔTE`, and `03 KYOTO`) live in [`src/data/wardrobe.ts`](src/data/wardrobe.ts) with packed WebP atlases pre-baked into `public/wardrobe-atlases/`. Tunable simulation constants reside in [`src/config/wardrobeConfig.ts`](src/config/wardrobeConfig.ts):

| Group | Constant | Default | Role |
| :--- | :--- | :--- | :--- |
| **Camera** | `CAMERA_CONFIG.lambda` | `4.0` | Damped `CatmullRomCurve3` camera position & lookAt settle rate (`smoothTime = 0.25s`) |
| **Scroll Scrub** | `CAMERA_CONFIG.scrollScrub` | `1.2` | GSAP `ScrollTrigger` scrub smoothing linked to Lenis ticker |
| **Pendulum** | `PENDULUM_PHYSICS.stiffness` | `38` | Semi-implicit Euler spring stiffness per hanger |
| **Pendulum** | `PENDULUM_PHYSICS.damping` | `6` | Angular velocity damping (`dt` clamped to `1/30`) |
| **Pendulum** | `PENDULUM_PHYSICS.idleSwayAmplitude` | `0.015` | Subtle continuous sine breathing sway per garment |
| **Rail Drag** | `RAIL_DRAG_CONFIG.inertiaFriction60fps` | `0.92` | 60fps-normalized drag release friction across last 5 pointer samples |
| **Rail Drag** | `RAIL_DRAG_CONFIG.snapVelocityThreshold` | `0.14` | Velocity threshold below which rails soft-snap to nearest piece |
| **Hover Flip** | `HOVER_CONFIG.debounceMs` | `80` | Delay before committing single-shirt 180deg flip, `+0.03` lift, `1.03` scale |
| **Pull Detach** | `PULL_INTERACTION_CONFIG.detachThresholdPx` | `120` | Vertical rubber-band distance before triggering `0.7s` `expo.out` Bezier flight |
| **Filter Chips** | `FILTER_CONFIG.staggerSec` | `0.03` | Per-item stagger offset for non-matching slide-down and repack glide |

To regenerate the 56 WebP atlases & textures after modifying [`src/data/wardrobe.ts`](src/data/wardrobe.ts):

```bash
node scripts/bake-wardrobe-atlases.mjs
```
