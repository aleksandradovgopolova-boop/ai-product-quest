# Buildworld — actor motion production contract

**Current implementation:** 2D hand-authored timing and scene movement applied to generated, composited raster sprite poses. No skeletal rig, generated video, speech or lip sync. Do not describe the current assets as a finished animation film. The accepted character concept and room layout are reference locks, not a guarantee that every frame passes art QA.

## One model, many scenes

Use the existing Zoe and Zero references from `dist/assets`, and the room blocking in `ROOM-LAYOUT.json`. Do not redraw the entire scene for each pose.

| Constraint | Zoe | Zero |
|---|---|---|
| Identity | Fuchsia short asymmetrical bob, green-grey eyes, expressive face, silver hoops, black rounded-square headphones, plum/cream striped rugby knit, graphite cargos, black/cream sneakers | Cream rectangular screen shell, golden eyes and mouth, dark joints, short legs and arms, small antenna. Minimal pink detailing. Never substitute wheels or green eyes. |
| Current pose sheet | `zoe-walk.webp`: 1536 × 1024; 4×2 cells, 384 × 512; cell ratio 3:4 | `zero-walk.webp`: 1774 × 887; 4×2 logical cells, 443.5 × 443.5; cell ratio 1:1 |
| Base stage box | 78% of stage height; bottom 5%; center anchor with −90% own-width rest offset | 36% of stage height; bottom 5.2%; center anchor with −5% own-width rest offset |
| Base floor origin | 50% x, 97% y; legacy walking poses need +3% vertical compensation | 50% x, 94% y |
| Physical scale at matched depth | Reference adult standing height | 44–48% of Zoe's visible standing height, target 46%; verify **opaque silhouette height** at runtime, not just CSS box size |

The current Zero sheet uses a legacy half-pixel logical grid; the existing percentage sampling can render it but future exports must have an integer cell grid and an adequate transparent gutter. Keep the current source unchanged until a new sheet is continuity-checked. If assets change, update dimensions/anchors and tests in the same commit.

Grid, zero-based: row 0 walk contact / passing / opposite contact / opposite passing; row 1 idle / conversational gesture / laugh / raised palm. These are authored semantic poses, not automatically interpolated rig joints.

## Reusable timeline

`dist/motion-catalog.js` is a pure catalog: actors, geometry, names, semantic poses, finite clip duration, static pose fallback and frame choreography. It can render a Base actor node with the same HTML/CSS contract and generate static atlas rules. Scene-specific travel and body acting stay in `duet.css`; prologue camera and blocking stay in `intro.css`. For a new actor scene, use the catalog instead of manually copying frame numbers.

| Clip | Time | Frames | Reduced motion |
|---|---:|---|---|
| idle | 0 | neutral standing | neutral still |
| walk | 1200ms | 3 cycles × 4 cells, settles into idle | neutral still on stage floor |
| wave | 900ms | alternate conversational gesture and palm | gesture still |
| laugh | 850ms | idle into joyful pose, light existing transform | laughing still |
| highfive | 1040ms | anticipation, palm, reaction, palm | palm still; if visual contact is unclear use the agreed illustrated cut rather than fake contact |

The high-five is a choreographed two-actor beat. Test that limbs meet; the frame table by itself is not proof of physically correct contact. No animation controls XP, scene progression, unlocks or user wait time. Repeat only on a user action; no infinite motion, no forced countdown or blocking interaction.

## Efficient production procedure

1. **Script the action, not six pictures.** Write a one-sentence character intention, start/anticipation/contact/settle pose, time budget, interaction trigger, and reduced-motion final pose. Reuse existing poses and assets when sufficient.
2. **Lock the model sheets first.** Original references above; same clothes, scale, colour, silhouette, light source and face geometry. For novel actions, commission/generate a coherent contact sheet from those references; do not independently generate unrelated consecutive frames. Approve the full sheet before cropping/export.
3. **Register the stage.** Same room background (immutable prop positions), shared depth and horizon, fixed floor baseline. Treat camera shifts as explicit scene cuts unless only actor transforms change. No image-generated background motion around the characters.
4. **Export and validate.** Transparent WebP, integer-sized cells, no opaque background islands, no stray fragments or chroma halos, no blurry identity features. Preserve the high-resolution source in the repository or authorized asset storage; do not ship unused full-size stills. Record sheet dimensions, grid, anchor, pose labels and intended duration.
5. **Wire motion declaratively.** Use one catalog entry and one stable actor selector; keep transforms and sprite cell stepping separate to avoid transform collisions. Prefer CSS transforms / steps or existing approved pose art before adding dependencies. If a future rig becomes necessary, evaluate a real open-source animation toolchain in a bounded experiment; compare authoring time, quality, runtime size, accessibility and license before adoption.
6. **Inspect, don't just assert.** Review start, anticipation/contact, final state and transition back to idle on desktop and phone. Reject/repair any pose that breaks identity or floor contact. Confirm the reduced-motion equivalent and keyboard interactions are usable.
7. **Keep a motion debt register.** Current sprite poses need ongoing cleanup where the alpha matte has stray edge pixels; legacy Zero atlas uses fractional cells. No skeletal interpolation, articulated fingers, contact simulation or full-body rig currently exists. Only introduce unique artwork when a real narrative action needs it.

## Release acceptance — actual verification required

- [ ] Normal/reduced OS motion and game toggle both render actor stills; no animation delays the dialogue or action.
- [ ] One coherent Zoe/Zero style across opening, Base, wearable reactions and chapter receipts. Same clothes and body proportions, facial expressions intentional.
- [ ] Alpha matte over light and dark test backgrounds: no visible rectangle, fringes, duplicate character, prop leftovers or neighbouring-cell contamination. Verify against an actual composited screenshot, not transparent RGB data alone.
- [ ] Silhouette and floor anchors consistent frame-to-frame. Actor standing visible height ratio 44–48% in matching depth; natural perspective only for deliberate close-ups.
- [ ] Review walk feet, waveform/gesture silhouette, laughter settle and high-five palm contact. No clipping, float, teleport, unsupported body distortion or hand mismatch. If palm contact fails, use the still cut and track the defect.
- [ ] Frames remain inside intended action and actor bounds at 360×800, 390×844, 768×1024 and 1440×900 (both RU/EN); no text or control covered by movement; keyboard focus clear.
- [ ] Repeated taps cannot queue lingering animation or block navigation. No progress/XP writes triggered by animation end.
- [ ] Asset load failure leaves styled stage and usable actions; first meaningful content independent of animation. Cold load and mobile-device timing recorded separately from asset bytes.
- [ ] New assets only when the scene intention demands them. Current atlas transfer is ~512 KB combined, stage plate ~182 KB; lazy-load Base art only when needed. New atlas target ≤300 KB per actor where visual quality permits. No new animation runtime dependency without measured value.
- [ ] Verify visual quality and sound mix with human eyes/ears. Automated catalog tests prove geometry, ordering and markup, **not** natural-looking acting, perfect alpha or cinematic polish.

## Current v0.19 implementation update
Existing scenes remain atlas-based. Optional idea beat on Base is a hybrid: one shared finite timeline animates Zero's actual cutout joints and continuous digital facial track; Zoe's existing semantic sprite poses follow normalized progress. Candidate human cutout is maintained only in `art/rigs/` and can be inspected in QA studio, not deployed. Walking, hair/cloth mesh deformation and contact choreography are still separate acceptance tasks. See RIG-PILOT.md for evidence.

## v0.20 motion reuse
The approved Zero rig now supports a two-step warm-up in place, plus shared interpolated digital expression tracks in its playground and idea scene. New motion uses existing atlas and cues. Zoe's seam repair and calibrated rig scale remain internal; a rigid segmented silhouette is not visually equivalent to her approved illustration. For future human animation invest in a clean overlapping lower-body cut/deformation model rather than generating unrelated frames. Keep QA candidates out of deployment.
