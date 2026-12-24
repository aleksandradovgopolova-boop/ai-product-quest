# Buildworld — First Playable v0.3
Private, bilingual code-first browser prototype. Seven locations, two playable chapters: Discovery Garden and Design Studio. Six missions (18 decisions), six artifact/knowledge cards, independent transfer recall, 60 XP. Design includes an interactive fictional A/B cart prototype, user flow, and acceptance criteria for AI coding agents. Optional Hub briefing describes team roles and responsibilities.
Progress uses stable mission IDs in browser localStorage; v1 and v0.2 completion, earned XP and mastery are preserved. No penalties for errors. The map is an original illustrative concept.
No backend, authentication, team features, actual payments, analytics, real experiments or production curriculum beyond Discovery and Design. Prototype decisions and quiz answers are client-side. The intended production architecture remains an AI-native modular monolith; this static slice is for concept and learning validation.
## Verification
Run `npm test` for transitions, localization completeness, chapter gating, migrations and XP invariants. Serve `dist/` over HTTP. Generated visual assets require final production art direction.
