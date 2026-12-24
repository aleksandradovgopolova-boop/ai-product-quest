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
