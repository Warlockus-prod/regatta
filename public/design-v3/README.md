# Design v3 assets

Created 2026-09-28. Image generation mode: built-in image_gen.
These images are not evidence of simulator quality or of a real location.

| Asset | Source | Use |
| --- | --- | --- |
| hub-learn.webp, hub-practice.webp, hub-race.webp, hub-menu.webp | Frames of the real 3D scene, `scripts/capture-hub-scenes.mjs` (2026-11-28 for practice and race), 1200 x 600 | The top of the Learn, Practice, Race and Menu tabs and the race lobby (`src/lib/product/hub-scenes.ts`); native copies `mobile/assets/design/hub-*.jpg`, 960 x 480 |
| home-hero.webp | The app's drone photo of a bay (`mobile/assets/design/home-hero.jpg`), 1200 x 675, quality 80 WebP | Web home (audit 2026-11-28, finding 6: it no longer repeats the Race tab's frame) |
| sailing-editorial.webp | Newly generated image, 1440 x 960, quality 82 WebP | Former web home and lobby atmosphere, unused in code since package 9 |
| mobile-home-concept.png | Newly generated mobile UI concept | Design review only, no baked UI in application |
| yacht-anatomy-photo.webp | User-supplied handoff photos/r26-03.jpg | Review anatomy with proportionally placed hotspots |

Native derivative: `mobile/assets/design/sailing-editorial.jpg`, 960 x 640,
164449 bytes, required statically by native home. Confirm use rights for the
supplied photo before public publication. Original handoff unchanged and local.

Generation briefs:

1. Editorial: photorealistic wide 3:2 unbranded 40-foot cruising sloop, mainsail
   and headsail, modest heel, Mediterranean blue/turquoise water, rocky pine coast,
   late afternoon natural light. Elevated astern-quarter view, yacht right of
   centre, open water left for live text. Off-white sailcloth, navy canvas,
   subtle wood. No text, UI, watermark, brand or specific location claim.
2. Mobile concept: one centered iPhone screen, Russian learning home. Warm ivory
   F7F5F0, navy 123247, action blue 006EA6, confirmation 006D70, sand E9DDC7.
   Clean system sans, readable text, restrained phone frame, image-led home,
   one continuation action, sample mainsheet lesson. Five equal bottom tabs
   ending with Menu; no inflated floating central button, certificates or fake
   skill statistics. Demo theory count belongs only to the concept illustration.

Next asset batch, not generated yet:

- Independent sail close-up cover, no technical arrows baked in.
- Onboard preparation cover with no unsafe line handling.
- Gentle/overcast/evening environment concepts to guide the same 3D scene.
- Real model renders of anatomy and winch/clutch from Blender, not imagegen.

Technical arrows, labels, controls and assessment states are live UI/SVG.
