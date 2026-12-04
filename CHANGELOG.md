# Performance and memory work — 2026-12-04

## Collection redesign

- Replaced the scroll-pinned 3D corridor with a light suspended-garment rack that follows the New Arrivals art direction: chrome rail, large garment artwork, quiet editorial type, and clear product controls.
- Kept all 56 wardrobe pieces available through capsule and category filters. The rack renders only the active piece and nearby neighbours, with swipe, arrows, front/back flip, inspection, and quick add.
- Routed collection inspection through the shared product view and preserved the filtered list for its previous/next controls. Updated the footer label to match the new section.
- The production bundle now omits the 3D collection runtime. Local build and TypeScript lint pass; browser checks covered desktop and phone layouts, capsule/category filters, and product inspection with no console errors.

### Premium motion pass

- Added a staged collection reveal, rail draw, subtle scroll parallax, capsule colour wash, spring-based garment movement, front/back turn, and a live collection progress line.
- Added horizontal trackpad browsing over the rack while vertical wheel scrolling continues through the page. Rapid lateral wheel input is rate limited so one gesture does not skip several pieces.
- Animated product information as the active garment changes and increased section top spacing so the fixed navigation does not cover the collection title on phones.
- Reduced-motion mode removes the new transitions and parallax. Browser checks covered arrows, flip, horizontal browsing, continued vertical scrolling, and mobile layout without console errors.

## Fixed resource lifetimes

| File | Cause | Change |
| --- | --- | --- |
| `src/components/wardrobe/InspectionOverlay.tsx` and `useGarmentMaterials.ts` | Each inspection made a new garment material set without an explicit disposal path. | Dispose the item's PBR materials after its inspection mesh unmounts. The cleanup defers one task so React StrictMode's effect replay does not dispose a live material. |
| `src/components/wardrobe/HangingShirt.tsx`, `PlinthShowcase.tsx`, and `useTrackedTweens.ts` | Imperative flight and return tweens could outlive their mesh. | Track and kill active tweens on unmount. |
| `src/components/wardrobe/InspectionOverlay.tsx` | Feedback timeouts could update a closed overlay. | Clear them on unmount. |
| `src/components/wardrobe/Alcove.tsx`, `HangingShirt.tsx`, `InspectionOverlay.tsx`, `InstancedHangers.tsx`, and `useDisposeOnUnmount.ts` | Imperatively created word/shadow textures and hanger/trim geometries had no explicit unmount disposal. | Dispose owned resources after unmount while preserving StrictMode replay. |
| `src/components/wardrobe/shirtTextures.ts` | The procedural fallback loaded an intermediate SVG texture and retained it after copying its image. | Dispose the intermediate texture. |

## Reduced frame cost

| File | Change |
| --- | --- |
| `src/components/wardrobe/HangingShirt.tsx`, `PlinthShowcase.tsx`, `InstancedHangers.tsx` | Reuse vectors and the hanger transform object inside frame callbacks. |
| `src/components/Cursor.tsx` | Stop the cursor RAF when both layers have settled; resume on pointer movement. |
| `src/components/Rack.tsx` | Stop the rack RAF while its stage is outside the viewport or the tab is hidden. |
| `src/components/wardrobe/WardrobeScene.tsx` and `WardrobeSection.tsx` | Pause demand-frame invalidation off screen and in hidden tabs; cap idle updates at 30 FPS. Device-based quality selection avoids treating intentional idle frames as a reason to degrade the scene. |
| `src/config/wardrobeConfig.ts` | Cap phone DPR at 1.25. |
| `src/components/wardrobe/LightingRig.tsx` | Disable the lens depth-of-field sampling while scrolling. |
| `src/components/wardrobe/WardrobeSection.tsx` | Contain pinned-panel layout/paint and remove animated backdrop blur over the stage. |

## Debugging and measurements

### Smoothness pass

- Kept garment materials in a stable transparent shader variant, so filtering no longer recompiles their shaders mid-animation.
- Replaced the new-arrivals rack's animated CSS brightness filter with opacity and avoided repeated z-index writes.
- Capped medium and low rendering resolution at device-pixel ratio 1. Medium tier renders without ambient-occlusion and bloom passes; high tier keeps them, with the ambient-occlusion buffer at half resolution.
- Reuse shadow maps while the scene is still. Refresh them during garment and rail motion, at most 20 times per second. Medium tier omits trim and hanger shadow casting.
- Removed the automatic performance monitor because its sample includes the intentionally limited 30 FPS idle period and can incorrectly downgrade the scene.
- A clean 874 CSS-pixel browser reload sampled 160 draw calls, 23 shader programs, and about 23 idle frames per second with medium settings. This is an idle sample, not an interaction frame-rate benchmark; no verified 60 FPS claim is made.

### Collection refinement

- At tablet widths, move the capsule information into a compact side panel so the 3D wardrobe gets more height and clearer garment visibility. Keep the stacked layout on phones.
- Show material details and four direct product links in the tablet panel. The layout keeps capsule navigation and category filters accessible.
- Remove ScrollTrigger's additional 0.55-second scrub lag. Lenis handles wheel smoothing and the camera retains its frame-independent damping; reduced-motion mode keeps immediate progress updates.
- In the 874px browser view, the collection canvas measures 589px wide and the CÔTE garments remain visible while filtering to tees. The debug overlay reported one 60 FPS interaction sample with 67 draw calls; that single sample is not a sustained frame-rate benchmark. Browser console showed no errors during this check.

`?debug` in development enables `r3f-perf` and logs GPU object counts, draw calls, triangles, JS heap, ScrollTriggers, GSAP children, and registered event listeners every five seconds. The latest sample is also readable from the main canvas `data-wardrobe-debug` attribute. The tracker is installed only for dev `?debug`.

The pre-change site was not instrumented, so **pre-fix FPS, heap, and draw-call values were not measured**. These are observed post-fix browser samples, not a before/after claim:

| Check | First collection visit | After 10 collection scroll cycles and 20 open/flip/close cycles | Later active-stage sample |
| --- | ---: | ---: | ---: |
| Geometries | 130 (before lazy asset warmup) | 210 after warmup, then flat | 133 after a dev hot reload |
| Textures | 50 (before lazy asset warmup) | 78 after warmup, then flat | 49 after a dev hot reload |
| Programs | 30 (before lazy asset warmup) | 65 after warmup, then flat | 44 after a dev hot reload |
| ScrollTriggers | 19 | 19 | 19 |
| Registered listeners | 549 | 549 after overlay teardown | 549 |
| JS heap | 128 MB | approximately 110–131 MB after garbage collection | 151 MB |
| FPS | 21 | 17–37 during mixed scrolling and idle states | 23 |
| Draw calls | unavailable (counter reset between passes) | unavailable | 138 |
| Triangles | unavailable (counter reset between passes) | unavailable | 105,022 |

The first inspection added two geometries and one texture to the main renderer's counts; subsequent inspection cycles did not increase them. The interaction run lasted about four minutes, with the tab open longer while building and checking the code. Build passes. Chrome Performance traces, a controlled five-minute FPS trend, and real-phone testing were not completed.

## Remaining work

- The 360 inspection still mounts a separate `Canvas`; the main wardrobe canvas remains stable. Combining them without changing the modal composition needs a shared renderer/view refactor.
- The active sample of 138 draw calls exceeds the requested 120 target. Static alcove mesh merging and material/geometry consolidation need profiling and visual comparison.
- Garment atlases are tiered 1K/2K WebP. KTX2 conversion and a measured GPU texture-memory budget are pending.
- The stage continues 30 FPS idle cloth motion while visible. A shader time update or complete idle suspension needs visual validation.
