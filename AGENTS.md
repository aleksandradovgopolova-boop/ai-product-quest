# Buildworld — AI-native development contract

Build the original game, not a web dashboard. The product is a 21-day product engineering adventure for solo founders using AI agents. Preserve RU/EN, accessible controls, local progress, modular monolith, and independence from AI-Ops Kit. Do not use Figma; use code and on-device previews. Do not introduce paid services/libraries or a game engine without a demonstrated need.

## Asset and motion work (read before any art task)
1. Read ART-DIRECTION.md, ROOM-LAYOUT.json, ASSET-PIPELINE.md, ANIMATION-PRODUCTION.md and the current asset manifest. Reuse existing silhouettes, poses, facial expressions, room plates, and audio when they meet the task. Never generate independent consecutive frames or replace an approved room.
2. For a new character pose, use approved references as input; preserve silhouette, proportions, clothing, colors, facial geometry and relative scale. Zero has arms/legs, rectangular ivory shell, yellow digital eyes/mouth and minimal magenta accents. Zoe has fuchsia bob, green eyes, silver hoops, square black headphones, plum/cream striped rugby, graphite cargos. No wheels, random accessories, or AI-generic redesign.
3. Generate only missing key poses/scene art, in a batch with a precise brief and acceptance criteria. Reject defects before importing (hands, duplicate accessories, inconsistent props, model drift). Distinguish generated concept art from reusable animation components. New scene imagery never implies a verified rig.
4. Keep original source/reference in an authorized working area. Optimize approved runtime assets using WebP/MP3, never overwrite the original source. Add manifest entry including dimensions, byte budget, intended role and atlas layout. For future rigs use an editable source file and export a web runtime derivative; choose open-source tooling (e.g. Blender) only when the pilot validates it. Do not add a runtime dependency for basic keyframes.
5. Animate the existing actors, separate foreground from the stable scene; use motion catalog and semantic cues. One-shot motion must finish, focus and navigation remain responsive, reduced motion shows deliberate static poses, no movement controls progression or gives XP. Sound only after user action and respects settings.
6. Run `npm run assets:check` and `npm test`. Use QA studio with the existing preview workflow for motion and continuity inspection; check new interactions on mobile and desktop in RU/EN. Record observed evidence and any defects in PILOT-TEST.md. No fake user-testing or visual-approval claims.
7. For a new release: small bounded commits, version bump, no destructive progress migration, verify deploy. No expansion of publication audience.

## Agent roles, parallel when safe
- Art director: owns model/room lock and selects reference versions; reviews before final acceptance.
- Character artist / animator: independent bounded pose or motion modules; uses canonical asset inputs. Do not rewrite game state.
- UI/game designer: owns action feedback, readable hierarchy, emotional reward without pressure.
- Engineer: integrates approved modules, validates budgets, state, performance.
- Reviewer: compares real frames and reference, checks language/keyboard/motion; documents unresolved defects.

Separate candidate generation from deployment. Agents share the same repository, coordinate file ownership, and integrate only verified changes.

## Service boundaries
Read ARCHITECTURE.md before state/auth/backend work. Preserve stable authored IDs and versioned saved data; no browser-side admin secrets. Personal accounts only for MVP; do not add teams or billing without a product decision. Atomic owner-scoped cloud writes require an expected revision; never overwrite a conflict, corrupt or future-version save. Do not market browser XP as server-verified. Execute npm run verify before a pull request; execute rollback-only SQL tests when schema changes. Never mutate unrelated Supabase projects, publish a candidate or merge independently staged work without explicit release approval.
