# Zoe QA candidate — alpha seam and scale audit (v0.20)
Status: not visual approval; keep under art/rigs and outside the published assets. No artwork changed.

## Evidence
Decoded the original 800×600 candidate WebP as RGBA (SHA-256 `a41ff32e6beb9bcbcd80807e3e1858d493e7a6060aa920d5e3b723d152258e67`).
For each of 121 uniformly spaced progress samples of the existing 2.4s idea clip, transformed each alpha mask with the same joint math, crop, scaling and mirroring as the engine. Counted nearest-neighbor pixel centers with source alpha >=128; actual browser smoothing and anti-aliasing can differ. Measurements in 430×720 rig-local pixels, **not** observed rendered browser frames.

| Seam | Before (min overlapping opaque samples) | After |
|---|---:|---:|
| torso–pelvis | 0 | 635 |
| torso–neck (both heads) | 0 | 237 |
| left knee–thigh | 373 | 373 |
| right knee–thigh | 373 | 373 |
| left elbow–hand | 126 | 126 |
| right elbow–hand | 128 | 128 |

All 14 expected adjacent part pairs now have positive overlap across the sampled clip (min 126). Raised pelvis drawing by 8px (hips/feet unchanged); lowered neck pivot by 12px. This avoids barely touching bounding rectangles while preserving a clean collar overlap. No new joint translations or new asset bytes.
Regression test uses conservative actually-opaque subrectangles of collar, torso hem, pelvis and both neck alternatives, and verifies their common geometric area over all 121 samples. It fingerprints the atlas so measurements cannot silently transfer to a changed export. The regular geometry tests still check fixed feet and stage bounds.

## Scale and attachment
- Neutral opaque bounds on Y: 63–674 inclusive, height 612; apex/reduced motion 59–674, height 616. All samples maintain sole pixel y=674 (bottom edge=675).
- To target visible height 73.7% of stage and ground edge at 92.7%, CSS height = 73.7% × 720/612 ≈ 86.706%, bottom = 7.3% − 86.706% × 45/720 ≈ 1.881%. Rounded 86.7%, 1.88%; do not apply to the existing raster actor. At apex visible height ~74.18%. Zero's established target size remains unchanged.
- Both head variants and hands remain discrete swaps on semantic beats (not blended shapes or lip-sync). Wrist placement keeps positive opaque overlap, but a render can still show an awkward cuff, lighting mismatch, duplicated outline or cutout puppet appearance.

## Remaining acceptance prerequisites
Review calibrated side-by-side at identical scale against established raster art, inspect shoulder/neck/cuff seams and entire silhouette at neutral/apex/release with contrasting backgrounds, verify head likeness and switching, check short and long viewport actor collision/ground. No browser verification in this audit. No release of the candidate until the visual acceptance gate succeeds. Shoes and legs are planted; this is not a human walk cycle. Existing palm/head swaps and rigid hair lack mesh deformation, draw-order refinement, and authentic continuous facial animation.

## v0.21 candidate garment and asymmetric rest pass
The candidate remains internal; no new art file, runtime byte, or scene background. Reuse the full two-pocket pelvis panel from the **same** 800×600 atlas instead of showing a narrow waistband over two separately pocketed thigh pieces. Narrow the thigh rectangles and render them beneath the longer overlapping shin cuts and pelvis. Keep shoes in front of cuffs. Shift pelvis 6 rig-local px toward left stance, tilt the torso 1.5° and oppose that with the head; favor an asymmetric resting elbow posture. Both foot world anchors and the clip's neutral reset are unchanged. This is a garment layering and staging experiment, not a new character turnaround or mesh.

Re-ran the actual decoded alpha-mask intersection audit (alpha ≥128, 121 samples, rig-local integer-pixel centers): minimum torso/pelvis 613, collar/neck 237; direct pelvis/shin 830 (left), 768 (right); thigh/shin 1529 each; shin/shoe 1511/1520; shoulder/torso 1879/1126; sleeve/forearm 826/804; wrist/hand 126/128. Pelvis-to-thigh overlap 8365/7568. All sampled silhouettes retain sole y=674; neutral top y=63 and peak y=59, so the previous matched-scale CSS calibration still applies. The regression now asserts full-panel layering, direct opaque garment/shin cores (alpha minima 253/252, same fingerprint), asymmetric rest, planted feet, seam overlap and all existing graph/crop checks. These are geometric results, not a visual acceptance claim. The stiff stance, cutout shading/texture transitions and discrete wrists/head can still fail actual art review. No implementation of walking, continuous facial motion, cloth or hair deformation in this pass.
