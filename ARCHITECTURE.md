# Product Engineering Quest — service foundation
Status 2026-12-24: implementation branch, not production release.

## Architecture decision
Retain the code-first ES module browser runtime and one Supabase Auth/Postgres backend.
No framework migration, AI-Ops kit dependency, Figma, paid runtime, distributed services or client-side service secrets. UI, learning rules, scene/asset code, persistence, identity and cloud transport are separate modules. Do not split into microservices without measured need. Future games use a distinct stable game ID; not the brand name or locale.

| Boundary | Responsibilities | Source |
| --- | --- | --- |
| Game shell | Rendering, keyboard, modal focus, routing | app.js, game-shell.js, account-ui.js |
| Learning | Mission/question/option IDs, earned ledger, progression, recall, lab evidence | model.js, missions.js, campaign-content.js |
| Project | Personal drafts, export, historical artifacts | project.js, project-ui.js |
| Storage | Guest validation, compare-before-write; corrupt/future saves blocked | persistence.js |
| Identity | Email OTP, session rotation, profile, transport | account-client.js, account-config.js |
| Cloud | One atomic revisioned snapshot per owner/game; one in-flight request per attachment | cloud-save.js, supabase/migrations |
| Art/motion | Existing production contracts, no state mutations | motion/asset manifests |
| Verification | One compact CI job; release allowlist | tools/release-check.mjs, .github/workflows/verify.yml |

## Personal MVP business rules
Guest: local progress and project; no signup wall. Account personal only, no team features. First login offers explicit saved guest import or fresh start; existing cloud save never replaced with guest data. Sign-out returns guest state, not another user's state. Profile name and language; language and accessibility also in campaign state. Account progress/project saved together. Revision starts at 1; expected revision 0 only creates. SQL CAS rejects stale revisions; no last-write-wins or destructive auto-reset. Offline changes held in memory, explicit retry, backup and discard confirmation; durable offline account cache is not implemented. A network error after a committed write may produce a conflict on retry; retain local changes and backup rather than force overwrite.

RLS isolation uses authenticated user ID from verified Supabase token, not user ID from browser for saves. Public RPC calls hardened private function; only owner reads; no direct writes. Profile updated_at server-side. Browser key is publishable only; no admin key. Session persistence is opt-in and requires Web Locks; no session tokens in UI or backup. Client learning state and XP remain self-reported—not trusted certification, payments or organization reporting. Server-attested answers and rewards must be introduced before those features are offered.

## Release and acceptance
- Dedicated project ai-product-quest created and migration applied; rollback-only SQL verification passed against actual database (two users, per-game isolation, grant boundary, stale write, profile ownership, deletion cascade). No fixture data retained.
- Live OTP login remains blocked until Supabase Auth email templates use {{ .Token }} and production SMTP is configured. Default provider delivery must not be assumed usable for external testers.
- Before inviting pilot users: verify email delivery and real login across browsers, restore only chosen session, sign-out, second-user isolation, slow network/reload, keyboard/mobile RU/EN, saved profile, guest import/fresh choice, offline/conflict backup. Configure allowed origins/redirects and CSP compatible with actual host; ensure auth limits and anonymous Auth disabled. Confirm privacy disclosures, account deletion/export workflow and operational ownership. Do not publish until approved.
- Local verify covers model evolution, draft persistence, release checks, mock auth requests and cloud queue. SQL tests run separately against Supabase via an authorized operator.
- No fabricated assessment, no claims of end-to-end real account testing until completed.

## Ordered backlog
P0 before onboarding real users: configure email OTP and verified SMTP, email delivery and real two-user E2E, account deletion/export and recovery UX, durable account-scoped offline queue + explicit remote conflict reconciliation, smoke across RU/EN and responsive layout, hosting/CSP and access review. Reconcile separately staged animation changes with independent review.
P0 course candidate: 18 missions across 6 chapters, 18 optional project drafts. Preserve authored IDs and earned XP. Proposed 21-day pace: 18 missions plus 3 flexible days for team/roles, recall, and applying artifacts to a real product; these flexible days are not new authored missions. Validate learning depth with pilot.
P1 after pilot: anonymous consent-aware event telemetry, onboarding conversion, lesson funnel and repeat practice; optional team/roles only if validated. Monetization and certified outcomes separate, requiring server-trusted rules; no payment set up now.

## Next architectural gates
Google/GitHub OAuth with verified callback, account-scoped durable offline queue, explicit conflict recovery, server allowlist for stable game IDs, and domain-origin migration before public pilot. Keep legacy keys: changing the host still requires explicit guest transfer or cloud login. Introduce a shared catalog contract when a second real game exists; do not pre-build a generic engine.
