# Buildworld — asset production pipeline

The shipping HTML game remains code-first and framework-free. Asset tooling uses Node's standard library only. The manifest fingerprints the deployed baseline; it does **not** certify the art as human-drawn, continuity-approved, or final production animation.

## One batch, from brief to release

1. **Brief and reuse.** Assign an asset ID, intended scene, target size, crop, format, motion state and byte budget before generation. Use the existing art direction, canonical character/room plates, and approved palette. Check the current asset registry to reuse existing assets instead of regenerating. Use original or authorized art/audio; retain source and attribution records where relevant. Keep soundtrack and SFX rights/permissions separate.
2. **Generate candidates, not consecutive frames.** Produce the approved character master/model sheet first; make a transparent atlas with registered cell sizes, fixed baseline, matching silhouette, outfit, proportions, face and lighting. For a single scene use an immutable background plate and position independent actors with CSS transform/opacity or stepped atlas frames. Do not regenerate furniture or other scenery between adjacent frames. For a new, clearly different location, a standalone scene plate is appropriate. See ART-DIRECTION.md, ROOM-LAYOUT.json and RELEASE-ART-QA.md. Keep raw sources outside the deployed `dist/assets` tree; don't erase existing originals.
3. **Review before registration.** Inspect each candidate at full size and at actual desktop/mobile render size. Verify stable identity and props, correct fingers/eyes, frame-to-frame contact/scale, no double actor or alpha halo, readable silhouettes, visible action. Inspect every occupied atlas cell and transitions; no stretching, seam bleed or jump at loop closure. Test reduced-motion and text/action usability independently of artwork. For audio listen to the clip, verify purpose, audibility, smooth endpoints and relative loudness, no accidental silence; preserve independent effects/master controls. Record actual visual/audio review, not assumed quality.
4. **Optimize a copy.** Use WebP for images and MP3 for the current audio runtime. Encode to a new candidate filename, then inspect dimensions/alpha and compare visual/audio quality; never run an automatic destructive optimization over the approved source. Keep original image/audio and generation parameters available for later re-encoding. Restrict background prefetch and use current/next scene only; avoid loading later assets during cold start.
5. **Register.** Deploy accepted runtime copies only under `dist/assets/` with lower-case, stable kebab-case names; `audio/` is the audio subdirectory. Variant names should use a meaningful suffix rather than random IDs. Keep legacy approved URLs stable where they are referenced by saved behavior. Use the inspector (below) to extract exact dimension, alpha flag and SHA-256 identity; add one manifest row with kind and realistic maxBytes. For an atlas, record grid columns/rows and every cell's name in row-major order. Atlas grids should be integral; only the existing zero-walk legacy sheet has a recorded 0.5-pixel edge tolerance. Do not silently expand budgets or overwrite fingerprints simply to get a green check: review actual change, intentional references and reasons first.
6. **Integrate and validate.** Reference the asset from the owning runtime module/CSS. Update any canonical slot or opening asset list only when intended. Run asset gate and tests; verify responsive browser loading, no missing assets, art/animation and sound quality in the actual game. A hash/dimension test cannot verify image semantics, motion quality, exact perceived scale, safe crop, audio quality, or performance on a real device.

## Commands (read-only)

```
node tools/asset-check.mjs
node tools/asset-check.mjs --inspect dist/assets/founder-workshop.webp
node --test tests/asset-check.test.js
```

The checker does not resize, delete, generate or upload files. It reports missing/extra/duplicate assets, path/format problems, invalid WebP headers or MP3 frame signatures, exact dimensions and alpha flags, SHA-256 drift, invalid sprite-grid metadata, canonical-role omissions, unregistered literal source references and missing dynamic SFX declared in `sound.js`. Literal source checking is intentionally bounded; adding a new computed asset path registry requires a corresponding validator rule. Non-referenced registered assets and the documented legacy atlas rounding produce warnings, not a false "approved" status.

### Register a new image

Inspect the file after optimization; use its exact `width`, `height`, `alpha`, and `sha256`; choose `kind` (`scene`, `portrait`, `atlas`) and `maxBytes` from its purpose. Example shape (placeholder hash, not a registry entry):

```json
{
  "path": "new-workshop.webp",
  "kind": "scene",
  "width": 960,
  "height": 540,
  "alpha": false,
  "maxBytes": 100000,
  "sha256": "<paste the inspector value>"
}
```

For atlas art require transparency and add `"grid": {"columns": 3, "rows": 2, "frames": ["pose1","pose2","pose3","pose4","pose5","pose6"], "edgeTolerancePixels": 0}`. A new audio entry instead uses path, `kind` = `effect` or `music`, `maxBytes` and inspector hash. The byte budget is a hard ceiling, not actual file size. A new file is rejected until registered. Use the canonical role map only for shared assets; standalone workshop or story art is not a replacement for the prologue room.

## Delivery budgets

- Registered title/prologue images ≤800,000 bytes (aggregate accounting, **not** a network/LCP measurement).
- All deployed asset files combined ≤4,000,000 bytes.
- Per-asset budget sized by usage: opening stills and UI atlases substantially below general-purpose scenes; SFX ≤16,000 bytes each; background music ≤200,000 bytes. New assets need a documented budget.
- Legacy files `intro-camera.webp` and `intro-wave.webp` are preserved in `art/reference/`, not shipped. Runtime uses the shared room and atlases. New workshop high-resolution source is in `art/source/`.

Asset review is a separate production gate: "PASS" means registry integrity and byte budgets, **not** final art approval.

## Local visual review
Run `npm run qa:prepare` to stage the internal asset studio and pilot test in the static preview, then use the normal Sites preview. Open `/__asset-studio.html` for the actual actors, floor guides, locale and reduced motion; run `/__qa.html` for functional regression. These files are not product pages. Run `npm run qa:clean` before packaging. The staging helper refuses modified/colliding files.

### Articulated cutout pilot (v0.18)
For Zero, preserve the transparent source atlas and its explicit crop/pivot data in `dist/zero-rig.js`. The deployed derivative can be regenerated without network access:
```sh
ffmpeg -hide_banner -loglevel error -y -i art/source/zero-rig-master.png -vf scale=720:720 -c:v libwebp -quality 85 dist/assets/zero-rig.webp
node tools/asset-check.mjs --inspect dist/assets/zero-rig.webp
```
Register changed bytes only after visual review. Never convert the Zoe candidate into a published atlas until the torso is arms-free, skin/clothing seams and head proportions pass visual review, and a matched-scale pose comparison is accepted. Follow `RIG-PILOT.md` for contact constraints and motion QA. New clips should be data-first and add tests for joint limits, planted limbs, playback cancellation, and reduced motion.
