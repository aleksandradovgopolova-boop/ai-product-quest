# Release art / UX gate — 25 December 2026

**Scope:** first-user private beta, not final cinematic animation or the full 21-day course. Review baseline: v0.6.1, 23 December. Status: **gate not passed yet**; targets below require browser validation after implementation.

## P0 — cold load and interaction

- [ ] Meaningful opening copy and both actions (continue, skip) visible from first render, independently of art and motion; no forced waiting. At baseline `greeting-in` hides the greeting for the first 61% of 2.15 s; remove this behavior.
- [ ] Optimize scene and sprite images to quality-checked WebP (or equivalent). First visible visual ≤500 KB, critical transfer ≤800 KB as target; do not download all scenes up-front. Baseline: three prologue PNGs ~4.2 MB, idle callback fetches unrelated Base PNGs ~5.4 MB, total asset directory 26 MB. Keep source PNGs outside the deploy bundle if not referenced; never delete sole source assets.
- [ ] Prioritize one actual first visual (preload/fetch priority); defer Base and other scene assets until user intent or after the active page settles. Preload/decode next state sparingly; never replace existing art with an undecoded image. Slow/missing art must fall back to a neutral scene gradient and readable text, not a blank screen.
- [ ] Cold-cache browser smoke with slow-network throttling (1.5 Mbps downstream, ~150 ms RTT, CPU slowdown 4×): greeting and click action usable within 2 s target, LCP ≤2.5 s representative broadband target; no visible blank artwork flash or broken image. Record actual measured load/transfer and device profile; don't label targets achieved without measurements.
- [ ] Click/tap continue, skip, language switch, browser back/reload during first beat; no forced replay of intro or unexpected restart of motion, no lost learning progress.
- [ ] Validate no failed image/network requests and no uncaught JS errors throughout prologue → first mission → map → Base. Verify cached repeat visit.

## P0 — art continuity and accessibility

- [ ] Same immutable room plate throughout connected beats. Lock 16:9 crop, perspective, window/guitar/pouf/laptop/lamp/stool/rug position and sizes; only characters/expressions/pose layers move. No full-room generative redraw in between. When intentionally changing shots, explicit cut; no accidental camera jump.
- [ ] Align transparent intro character layer exactly with room plate dimensions/position; no double-shadow, alpha halo, cropping seams or visible chair/desk geometry change. QA desktop and mobile crop separately.
- [ ] Keep approved Zoe identity, clothing, headphones, hair, and approved Zero model (cream shell, dark joints, short arms/legs, golden screen expression) consistent. Do not mix alternate model/eye-color concepts. Same physical scale: target Zero full standing height ~44–48% of Zoe height, same depth and shared floor baseline. Seat/gesture changes must not stretch heads/body proportions.
- [ ] Movement is short, readable, natural: stable foot contact, no frame-size/position snapping, no duplicate actors, no sliding during idle, no out-of-stage clipping. High five should visibly meet hands; if not, prefer a deliberate short illustrated cut to a broken walk/jump. Prefer transform/opacity and atlas frames, no long filter-heavy motion. Animations must not obscure or delay CTA.
- [ ] Test 360×800, 390×844, 768×1024, and 1440×900 both RU/EN. Critical text and actions legible, no horizontal overflow, keyboard focus visible, touch targets ≥44px where possible, bright character art doesn't conflict with text contrast. On small screens show readable art crop (both characters if feasible; deliberate tighter crop acceptable if neither face clipped).
- [ ] OS reduced motion + in-app reduced motion: stable static hero and final poses; no camera movement, blinking, forced fades or animated choreography; all learning actions still work.

## P1 — first-session polish / first users

- [ ] Before shipping, human review the opening and Base sequence on a cold mobile browser and desktop. Capture first-frame, settled first beat, second beat, first mission and Base; compare approved stills. Record any remaining limitations.
- [ ] Keep user-facing language honest: current experience has authored pose sequences and cinematic stills, **not** full skeletal animation or voiced scenes; playable chapter coverage and data/progress behavior honest.
- [ ] Feedback loop: ask first users whether page felt ready quickly, character transitions were coherent, and how easy it was to reach first mission. Log feedback with viewport/network details and prioritize technical blocker before new art.

## 0.7.0 candidate verification
- PASS: 33 Node tests, asset budgets, cover→Play→Space→RU/EN→checkout→first mission→wrong answer→reload→correct answer in isolated local browser. Mute toggle persists.
- Actual file bytes: cover ~106 KiB, three intro WebPs ~647 KiB, full dist ~2.9 MiB. PNG originals retained in Git history. Audio ~204 KiB total, fetched only on user action.
- Browser capture timed out; visual frame-by-frame checks, mobile Safari/Android, throttled LCP, and human audio review remain **open release gates**. Do not claim numerical speed or a final animation rig from asset sizes alone. Verify access configuration and consent to selected pilot audience before external distribution.

## 0.7.1 candidate — interface polish
- PASS: 41 automated Node tests (intro, narrative/state, content, bilingual, optional feedback privacy and export).
- PASS: local Chromium iframe browser smoke on 360×800, 390×844, 768×1024, 1440×900, RU and EN. 104 explicit checks: cover, prologue, map, mission, both answer paths, Base, empty Codex/Practice, settings, pilot feedback plus map controls below canvas and consent. No horizontal document overflow in these fixtures. This is not native-device testing or a full state/keyboard matrix.
- Visual desktop screenshots reviewed: map, correct-answer exercise, intro fallback and settled room. Moved mission card above optional companion conversation. Keyboard Space advances prologue. Browser console extension errors observed; no app error in retrieved recent logs.
- Local navigation DOMContentLoaded measured 264–906 ms across fixture loads; warm/ordinary local environment, not a cold throttled-network LCP or production performance claim.
- Feedback UI manually accepts optional responses and explicit opt-in; copying/downloading is user-triggered, no backend. Browser smoke verified export enabled, not actual download or clipboard content. A pilot moderator script is included.
- Open: real mobile devices, accessibility AT and final visual motion/audio QA, slow-network/cold-cache LCP, full content and access authorization. Pilot remains private and 9 missions / 3 chapters.
