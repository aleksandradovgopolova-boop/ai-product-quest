# Buildworld interface contract — pilot 0.7.1

## Principles
- The environment tells the story. UI is a quiet game HUD, not a decorated dashboard.
- Every screen has one dominant next action. Never require players to manage XP, a pet or a streak before learning.
- Use the existing cover and character identity, fixed room layout and approved palette. No generated UI imagery, generic neon, excess gradients, floating pills or unnecessary badges. No Figma dependency.
- RU/EN both first-class. Natural informal Russian "ты", fully localized location names, English equivalents. Stable IDs never translated.
- Color supports meaning, not the only signal: selected answer, retry and correct answer remain readable; focus outline explicit.
- Map is exploration; mission is focus; Base is optional play; Codex is useful knowledge; Practice is low-stakes recall.
- Use CSS/native JS first; only add a library when it replaces meaningful complexity with measurable quality. No visual dependency for a single interaction, no framework migration before pilot.

## Screen hierarchy / states
| Screen | Primary action | Secondary / escape | State requirements |
|---|---|---|---|
| Cover | Play / continue | language, sound | quick static art, fallback, resume |
| Prologue | Continue | back, map | type/reveal, keyboard, reduced motion, stable line height, no wait |
| World | Start / resume next mission | explore locations, list, Base, replay | open, selected, complete, locked, future, progress |
| Mission | Check / continue / retry | ask Zero, return | unanswered, selected, correct, wrong, hint, simulated checkout/repo/tests |
| Receipt | Next mission / location | codex, map | rewards once; clear learned principle and reusable artifact |
| Codex | Repeat a learned card | world | not-yet-earned, unlocked, checked |
| Practice | Test skill / check | skills list | empty, selected, correct, retry, mastered |
| Base | Meet team roles | character actions, map | independent poses, no XP or progress for interaction |
| Settings | choose action | close | local progress, sound, motion, reset confirmation, pilot feedback |
| Feedback | copy report | download, back | no required rating; explicit local export consent; optional allowlisted diagnostics; no auto-send |

## Design agent acceptance
- Do not change approved artwork or model proportions without a direct request. CSS layout may frame but not distort images.
- At 360, 390, 768 and 1440 widths both locales: no horizontal page overflow, dominant action visible without unnecessary barriers, no overlap between map markers and controls. Semantic and tab focus sequence follows visual reading order where practical. Test actual 320px and landscape on additional devices.
- Ensure readable disabled/correct/error states, 44px actions where practical, visible keyboard focus, dialogs with focus return/trap, supported system/app reduced motion.
- Compare screenshots and gameplay before adding more styling. Validate key state transitions, reload, return, local-only progress. Keep private pilot scope clear; no external feedback sharing without user action.
- Keep original audio cues optional, no load-blocking or reward pressure. Do not introduce dependencies solely for aesthetic novelty.

## 0.9.0 — personal workspace
The optional “My project” surface separates player-authored work from training notes. A short contextual prompt opens from each completed mission receipt or Codex card, and the editor can also be reached by the top-level navigation. Saved drafts are labeled as drafts, not validated evidence. Keep the action secondary to continuing the mission. One draft per stable mission ID, no XP or mandatory completion. Explicit save and separate deletion; local only; Markdown export fences user content. Name and notes survive campaign reset. Closing an unsaved editor keeps the input for this session only. Do not send notes to agents automatically. A future game must use its own game ID and note schema.

### Game shell (0.10.0)
HUD: one gear, scene context and XP; no global locale or sound controls. Dock lives below the active scene, with four explicit bilingual labels and selected state. Keep title and prologue free of dock. A dialog makes all background content inert, including the dock. Preserve map marker geometry and footer below map; reserve dock space in the scrollable document. Settings use explicit pressed states and never reset the current quest or project. Amber = active/XP; pink = action; mint = completion.

### Scene mode (0.11.0)
Game canvas comes first. No full-width navigation bar, sidebar card stack, or framing border on the map. The desktop map uses the actual available height above its lower ribbon to keep waypoints reachable; the route is collapsible. On narrow screens the ribbon flows below the map and the dock keeps reserved space. Use surfaces and type rather than nested borders; retain focus and explicit answer feedback. Existing character assets are staged over the approved room art.

### Field kit (0.12.0)
The center gear slot is an action, never aria-current page. It opens a scoped dialog; dismiss restores gear focus. Pulse only reveals the existing authored clue on an unanswered mission; opening it does not change XP, attempts, selection, lab results, or progress. Remix opens the earned artifact directly after a mission or the existing archive outside a mission, not an additional progression step. It cannot interrupt an ongoing exercise through the gear dialog. Two fictional tools only: unfolding antenna-projector and cassette-charm archive. Use the actual gadget art in the related HUD slots, no encircling outlines.

## v0.13.0 — wearable inventory (supersedes the old two-device kit)
Canonical visible labels: Кольцо / Ring, Очки / Glasses, Наушники / Headphones.
- Ring: optional role selection (researcher, engineer, critic); chapter-specific authored agent briefing, copyable into user's own AI tool. Explicitly a training simulation, no network AI.
- Glasses: chapter-specific observation, assumption, check; retains optional question hint. No answer is auto-selected.
- Headphones: text-based Zoe/Zero debrief, actual available artifact and saved draft counts, chapter selection; open existing editor outside a live mission. Read-only in mission.
- No currency, new persistent state, forced unlocks, or XP changes. Existing five-slot HUD, RU/EN and keyboard modal handling retained.
- Illustrated sprite atlas six states, WebP. No external brands. No voice recording or live audio dialogue added in this iteration.

## v0.14.0 — Full-bleed interactive world
The world map is the only map navigation mode. Legacy mapList is ignored on load. On desktop the actual 3:2 map artwork and its marker plane share full viewport width; the free stage vertically crops the plane while maintaining marker alignment. Small laptop/ultrawide constraints may require page scrolling rather than clipping targets. The bottom quest HUD contains one context-dependent action colocated with mission information, plus one companion dialogue. Zero's optional response appears on tap. The Base remains a map location; replaying the prologue is in Settings.

## v0.15.0 — Visual and product design polish
Art direction reviewed by three distinct design agents (art director, product UX, game design), integrated under one visual system: amber navigation/progress; rose meaningful primary action; mint success; graphite unavailable. Keep approved artwork, positions, room geometry and map plane. One context-dependent CTA per world destination, neutral locked/completed/base navigation; accessible segmented mission progress; larger Zero target; active dock only glows. Modal field kit uses three illustrated devices, compact preferences, responsive project journal. Mission/receipt surfaces prioritize question, practical control, feedback, earned XP and Codex item, then optional own-product artifact. Motion respects reduced-motion settings. Scoped CSS modules polish-world, polish-missions, polish-panels; no new dependencies, AI calls, persistence, economy or sound.
