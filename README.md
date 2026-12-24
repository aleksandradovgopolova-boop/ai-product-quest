# ZOE & ZERO — hands-on simulation candidate

Current candidate: 18 missions / 54 decisions, 6 chapters, 180 XP. Production release drill and launch funnel lab require deterministic comparative evidence; fixture values are synthetic. Personal cloud save and account client added; dedicated Supabase migration applied and SQL isolation verified. Google/GitHub PKCE client and local pending-save recovery implemented; provider configuration, new game allowlist migration and live-user login remain unverified; current public/private preview is unchanged. See [ARCHITECTURE.md](ARCHITECTURE.md) for current scope and remaining gates. The notes below describe historical releases.
Private, bilingual code-first browser prototype. Seven map locations with centralized Russian/English names. Three playable chapters: Greenhouse, Studio, Workshop. Nine missions (27 decisions), nine knowledge/artifact cards, independent recall, 90 XP. Includes interactive fictional cart prototypes, a readable training repository, and a local code lab that runs two fixed functions against four deterministic cases (no arbitrary code execution). Optional Hub briefing covers product team roles.
Progress uses stable mission IDs in browser localStorage; v1, v0.2 and v0.3 completion, XP and mastery remain intact. No penalties for errors. RU/EN place names and learning phases share a single location registry. Zoe has authored step-specific dialogue; see UX-VOICE.md.
No backend, account, team mode, real GitHub or AI-agent integration, payment, analytics, real experiments or production curriculum beyond these three chapters. Prototype decisions and quiz answers are client-side. Production target remains an AI-native modular monolith.
## Verification
Run `npm test` for transitions, bilingual question and map labels, chapter gating, migrations, XP and code-lab fixtures. Serve `dist/` over HTTP. Generated visual assets require final production art direction.
## Story v0.5
New users enter a five-beat cinematic prologue with an interactive fictional checkout clue before the map. Replay from the map without losing progress. Zoe and Zero form a duo; contextual hints are attributed to Zero. See NARRATIVE-BIBLE.md for story, art/motion, 21-day roadmap, and acceptance criteria. The full 21-day campaign and animation rig are not yet implemented.
Zero v0.6.0: approved character with two legs, golden digital expressions; interactive body sprite with CSS screen transitions, optional character dialogue and gentle error context. No rewards or progress changes from pet interaction. The intro uses camera-POV illustrated keyframes with a short camera move; full skeletal animation and voiceover are future work.
The optional interactive Base scene now has two independent sprite actors, four-frame walk cycles, four replayable story beats (arrival, headphone gag, high five, support), three cinematic interludes, and a cozy room background. Uses CSS and native JavaScript only, no added dependencies; all core progress stays intact. Sprite animations are short authored pose sequences, not a full skeletal rig.
The opening begins with Zoe adjusting the camera, stepping back in a wider shot and greeting the player, followed by Zero's introduction and the checkout mystery. Keep one fixed room layout across new opening frames, use a closed blush-pink laptop on the desk and no keyboard in the opening shot. Replayable and skippable, both languages; no enforced wait.

## Pilot candidate 0.7.0 — 25 December
New visitors see the approved original cover illustration (asset restored from 0.5.1 source, not regenerated), then a skippable visual-novel-style intro with Enter/Space/Right to reveal/advance and Left to revisit. The first chapter remains accessible without watching the whole sequence. One immutable room plate and independently animated actor atlases replace the still-image crossfade. Returning visitors resume their existing local progress; no forced replay. Original sound cues and a quiet music loop are loaded after interaction, mute persists; they do not block navigation. Assets ship as WebP, not uncompressed PNGs (original PNGs retained in Git history). No global idle prefetch. Intro assets may be warmed after the cover decodes and are gated on readiness, with a cover fallback under slow/failing image requests. All visuals retain the original dimensions; WebP is lossy.
Scope remains a **small closed pilot**, not the full 21-day course: nine missions, three chapters; remaining locations marked in development. Local-only browser progress, no remote account or cohort analytics. Site access is currently private; explicit pilot audience and access method must be confirmed before sharing. See RELEASE-ART-QA.md.

## Pilot UX polish 0.7.1
A shared matte visual system, with pink primary actions, gold focus, mint success and explicit readable feedback. The selected location and next mission lead the map panel; map controls sit outside the artwork. Mobile layouts keep answer choices and core actions ahead of optional conversation; all interactive content is bilingual. Dialogue has stable typography during reveal; keyboard focus is restored after rerender, dialogs are focus-trapped and background controls inert. The original room and cover remain unchanged; existing sprite choreography uses more consistent contact and distinct gesture frames. Optional feedback is deliberately local: Settings → Pilot feedback, copy or download by choice after explicit consent. Never sends anything automatically. See PILOT-TEST.md and UX-SYSTEM.md.


## 0.8.0 — Observatory
Fourth playable chapter: risk-based testing (unit, integration, E2E), reproducible bug and regression, release gate. Twelve missions, 36 decisions, 12 artifacts and 120 XP. The race simulator executes a fixed local sequence against two algorithms; it models stale responses for different addresses, not network timing or every possible race. Both variants must run before the learner can submit the lab decision. No arbitrary code, no backend. Older nine-mission saves unlock Observatory while retaining 90 XP and mastery; production and launch are still in development.
Display brand is ZOE & ZERO (Зои и Зеро in RU). Stable game ID `product-engineering` lives separately in game-config.js; preserve the legacy progress key. Future DEX game should register its own content and progress key, not fork the platform or reuse this campaign state. No visible catalogue or DEX content yet.

## 0.9.0 — Shared moments and My project
Four chapter-specific duo dialogues unlock from actual campaign progress and remain in the Base album. Contextual Zero reactions and recovery-after-retry feedback never award XP; the chapter reward uses one short reveal on the earned transition, with reduced-motion support. Existing canonical artwork and pose sequences are reused, not regenerated. An optional tap-order planning puzzle appears in the decomposition artifact editor; it never blocks the campaign.

My project is an independent local notebook with one optional authored draft per completed mission, a saved product name, editing and explicit deletion, Markdown download and a count of saved artifacts. No fabricated research or automated AI generation. Notes survive the learning reset and a locale change; unsaved text is held only for the current session, while explicitly saved notes survive refresh. No backend or cross-device synchronization. Browser clearing removes local notes; export important work. Separate namespaced key leaves the existing game progress intact and prepares future games to keep distinct drafts.

Sound: separate music/effects preferences under the master mute, lower music/effects mix, reward cue priority, lazy audio cache, pause when hidden, new generated note-save cue (1.2s WAV source, encoded 1.224s MP3). No added libraries. Technical audio decoding/level check completed; subjective headphone listening remains unverified.

## 0.10.0 — Game shell
- HUD replaces the website-style navigation: scene context, XP and one settings entry; game dock for Map, Codex, Practice and My project.
- Settings available from title screen and prologue: RU/EN, master sound, independent music/effects and reduced motion. Existing progress and audio keys retained.
- World art, map positions and character assets unchanged; quest panel, waypoint states and consistent matte frames emphasize the game loop.

## 0.11.0 — Immersive scene mode
- World is an illustrated game canvas with floating objective and XP; mission, route and dialogue occupy the lower scene ribbon rather than separate sidebar cards.
- Mission and receipt use the room backdrop and transparent character staging, with one task surface.
- Matte surfaces replace most outlines. The focus ring, selected waypoint and feedback states remain distinct.
- Original artwork, coordinates, progress and settings keys are preserved. Narrow screens use vertically flowing scenes.

## 0.12.0 — Field kit
- Five tactile inventory slots, with illustrated objects instead of line glyphs. Map, Codex, Gear, Practice, and Project.
- Zero's Pulse is an unfolding antenna projector for the current authored clue. Zoe's Remix is a cassette charm that opens the existing artifact editor; no additional XP, charges, or forced steps.
- Original 2.5D sprite sheets with folded/deployed appearances, compressed WebP; no new persistent state. Both tools respect existing accessibility, localization, and progress.
