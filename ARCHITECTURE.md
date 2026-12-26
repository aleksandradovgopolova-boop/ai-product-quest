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
| Identity | Google/GitHub OAuth PKCE, session rotation, profile, transport | account-client.js, account-config.js |
| Cloud | One atomic revisioned snapshot per owner/game; one in-flight request per attachment | cloud-save.js, account-drafts.js, supabase/migrations |
| Art/motion | Existing production contracts, no state mutations | motion/asset manifests |
| Verification | One compact CI job; release allowlist | tools/release-check.mjs, .github/workflows/verify.yml |

## Personal MVP business rules
Guest: local progress and project; no signup wall. Account personal only, no team features. First login offers explicit saved guest import or fresh start; existing cloud save never replaced with guest data. Sign-out returns guest state, not another user's state. Profile name and language; language and accessibility also in campaign state. Account progress/project saved together. Revision starts at 1; expected revision 0 only creates. SQL CAS rejects stale revisions; no last-write-wins or destructive auto-reset. For an explicitly remembered account, pending snapshots are persisted before network writes, scoped by backend, game and verified owner. A non-remembered account keeps pending changes in memory with unload warning. After re-authentication and a successful cloud read, retry only at the saved base revision. Recognize identical server data after ambiguous ACK, otherwise stop on conflict; player can export local and explicitly adopt valid cloud snapshot. No automatic rebase. Local storage is not a cryptographic or atomic authorization boundary; compare-before-write/delete rejects observed tab conflicts, server CAS remains authoritative. Offline cold startup without a successful authenticated cloud read is not implemented.

RLS isolation uses authenticated user ID from verified Supabase token, not user ID from browser for saves. Public RPC calls hardened private function; only owner reads; no direct writes. Profile updated_at server-side. Browser key is publishable only; no admin key. Session persistence is opt-in and requires Web Locks; no session tokens in UI or backup. Client learning state and XP remain self-reported—not trusted certification, payments or organization reporting. Server-attested answers and rewards must be introduced before those features are offered.

## Release and acceptance
- Dedicated project ai-product-quest created and migration applied; rollback-only SQL verification passed against actual database (two users, per-game isolation, grant boundary, stale write, profile ownership, deletion cascade). No fixture data retained.
- MVP shows Google/GitHub only; OTP transport is retained internally for compatibility but not exposed. Disable email/anonymous auth providers for public launch. Configure OAuth client credentials in provider consoles/Supabase only (never in app or chat), exact callback and origin-aware redirect allowlist. Live provider login is not yet verified.
- Before inviting pilot users: verify real Google/GitHub login across browsers, restore only chosen session, sign-out, second-user isolation, slow network/reload, keyboard/mobile RU/EN, saved profile, guest import/fresh choice, offline/conflict backup. Configure allowed origins/redirects and CSP compatible with actual host; ensure auth limits and anonymous Auth disabled. Confirm privacy disclosures, account deletion/export workflow and operational ownership. Do not publish until approved.
- Local verify covers model evolution, draft persistence, release checks, mock auth requests and cloud queue. SQL tests run separately against Supabase via an authorized operator.
- No fabricated assessment, no claims of end-to-end real account testing until completed.

## Ordered backlog
P0 before onboarding real users: configure Google/GitHub credentials and redirect allowlist, disable other providers, real two-user E2E, account deletion/export and recovery UX, browser validation of durable account-scoped pending drafts and explicit conflict recovery, smoke across RU/EN and responsive layout, hosting/CSP and access review. Reconcile separately staged animation changes with independent review.
P0 course candidate: 18 missions across 6 chapters, 18 optional project drafts. Preserve authored IDs and earned XP. Proposed 21-day pace: 18 missions plus 3 flexible days for team/roles, recall, and applying artifacts to a real product; these flexible days are not new authored missions. Validate learning depth with pilot.
P1 after pilot: anonymous consent-aware event telemetry, onboarding conversion, lesson funnel and repeat practice; optional team/roles only if validated. Monetization and certified outcomes separate, requiring server-trusted rules; no payment set up now.

## Next architectural gates
Google/GitHub OAuth PKCE, durable pending drafts, explicit conflict recovery and the server game allowlist are now implementation candidates. Provider credential setup, actual database migration + rollback-only verification, real browser login and domain-origin migration remain gates before public pilot. Keep legacy keys: changing the host still requires explicit guest transfer or cloud login. Introduce a shared catalog contract when a second real game exists; do not pre-build a generic engine.

### OAuth operator checklist
- Google OAuth web application and GitHub OAuth app: provider callback is the dedicated Supabase project URL + /auth/v1/callback (not a game domain). Enable both in Supabase Auth. Keep secrets in Supabase only.
- Supabase Auth URL configuration: allow the exact approved game page (origin + path), no broad wildcard. After custom domain launch, add that new exact redirect.
- Verify provider consent, denied/cancelled callback, sign-out, remember and non-remember modes, owner isolation and pending save recovery on real devices.
- New allowlist migration is forward-only; original historical migration untouched. Unsupported existing game rows remain read-only. Apply and execute rollback-only SQL suite before release.

### Interactive lab contract (v0.24 candidate)
Production and launch have two comparative local simulations, gated by canonical reproducible reports. They run no external code, infrastructure, network or telemetry; course IDs, XP and saved schema are unchanged. Simulation evidence is transient, regenerate after navigation/reload before submitting an unanswered decision. Historical accepted answers remain valid. Local learner scores are not server attestations.

## v0.25.0 — course projection and optional scenes

The route is a read-only projection of ordered missions, stable completion IDs and locale. Days 1, 14 and 21 are optional navigation to team/market, review and project. Market is an independently open map location, not a chapter or a scored mission. Team and Market exercise state lives only in the current browser session and resets when switching account or resetting the game. The game view allowlist includes market; saved campaign progress, XP, cloud schema and authored mission IDs are unchanged. No dependencies or assets added. Existing map artwork is reused with a temporary Market marker; dedicated environment art and browser visual acceptance are separate gates.

## v0.26.0 — optional Market artifact and launch evidence review

`market.profile` is a reserved optional plain-text note ID, independent of mission IDs/rewards. It can be created before the first mission, edited/deleted explicitly, and exported in both Markdown and Codex brief. The existing project v1 key and owner/revision-scoped cloud snapshot remain unchanged. New writes use the existing MAX_NOTE bound; previously stored strings under this ID stay lossless on read until explicitly edited, as the historic schema allowed unknown artifact keys. The founder board and learning progress remain 18 mission items. No XP, fake market evidence, new cloud table or new runtime dependency. Launch evidence review is a read-only agenda over actual saved/available mission drafts, not a release verdict. Market and team quiz transient states reset on game reset without deleting authored artifacts.

## v0.27.0 — two optional practice labs and Market environment

Market sizing is a deterministic bottom-up fixture (not real data/revenue): TAM/SAM computed from buyer counts × annual price, SOM limited by qualified leads × conversion and onboarding capacity. Discovery exercise checks neutral interviewing, observations vs hypotheses, and a controlled next test. Each has three bilingual decisions, retry without penalty and independent transient state. Opened from Market and Practice, respectively; existing scored mission/XP/schema and account boundaries remain unchanged. Reset or account switch clears transient quiz state but no project notes. Market environment is a separate static WebP, not part of the opening preload. Art is a candidate, not a verified character rig or new map plate.

## v0.28.0 — agent dispatch and work orders

Task dispatcher is an optional deterministic practice module with four task cards and three dependency waves: shared contract, independent UI/test preparation in either order, and independent review after both. Selection/placement swaps preserve unique task IDs; feedback explains broken dependencies without penalties or XP. State is transient, isolated from campaign and cleared on account change/reset. No drag-only interaction or execution of agent tasks.

Personal work-order generation is a pure local projection of one explicitly selected, saved active artifact (18 mission IDs plus market.profile). Archived/unknown drafts are excluded; user content is escaped in UI and dynamically fenced as untrusted context in Markdown. The export describes a bounded task, builder, independent reviewer, evidence and report; it does not execute AI, transfer data, or claim evidence exists. An unsaved product-name edit is surfaced and is not silently exported. No new save schema, dependencies, server changes or asset files. Account choice/busy dialog cannot be dismissed by Escape while a required account decision is pending.

## v0.29.0 — transient editor safety and chapter celebration

Session-only project editing buffers are distinct from saved campaign/project snapshots. A pending-edit projection checks original stored name/notes against current buffers, displays resume/discard controls, and protects browser unload and account redirects/sign-out/cloud adoption until edits are saved or explicitly discarded. Discarding an editor buffer does not change the persisted artifact or pending cloud snapshot. Guest buffers retained in memory on activation also trigger the unload warning. Browser unload warnings are best effort and cannot guarantee mobile/tab-crash recovery.

For unreadable owner/game/backend-scoped pending drafts, a failed read may return the exact original string for an explicit authenticated local download. Known cross-scope envelopes are never returned. Export does not unlock the pending draft store, clear it, modify cloud state or repair it; automatic recovery remains blocked. The confirmation path for adopting valid data after an invalid draft is not yet implemented.

Chapter celebration uses existing high-five artwork and per-chapter authored dialogue, on explicit action. No new XP, data writes, animation assets or progression gates; the existing sound channel and mute setting apply.

## Browser verification and OAuth operator status (2026-12-26)

One existing loopback-only browser harness now has a dependency-free Node 22/Chrome launcher in the same CI job; no new test cases, matrix or paid service. Chrome must already be installed on the runner. It isolates a fresh browser profile and local origin, blocks external page traffic, fails on an incomplete or failed harness and cleans up. Local invocation: `node tools/browser-smoke.mjs`; optional `CHROME_BIN` selects an installed executable. CI run 51930121489 passed the existing browser harness (2016 assertions).

Supabase Site URL and redirect allowlist now contain exactly `https://buildworld-first-playable.dovgopolova.chatgpt.site/`. No wildcard or custom-domain change. GitHub OAuth app registered under the owner account with the exact Supabase callback; GitHub re-authentication completed and the GitHub provider is enabled; its actual login round trip has not been tested. Google Cloud Console returned HTTP 403; Google OAuth is not yet configured. Existing private site remains unchanged; no user login verified.

## v0.30.0 — integrated pilot candidate

The final training chapter hands off to a replayable season finale with counts computed from actual completed mission IDs and saved active artifacts. Optional Market and archived notes do not inflate counts. One primary action opens the personal project; map remains accessible, no new save keys, XP, dependency or credential. This is not a claim of real product launch or mastery. Runtime sign-in only offers GitHub because Google has not been configured on Supabase; the operator flag in account-config.js is changed when the Google provider is verified enabled. Existing OAuth callbacks are not disabled by that flag.

The main-targeted consolidated candidate supersedes the stacked review chain only after explicit release approval: the legacy Next/YAML implementation and its AI-Ops scaffolding are replaced by the existing migrated browser application, historical commits remain available, unrelated PR #15 is not included. No main merge, deployment or old PR closure in this iteration. The live database has only the initial personal-cloud migration; registered-game allowlist migration and rollback-only checks, actual OAuth login and hosted smoke are remaining release gates.

## v0.30.1 — read-only cloud recovery and evidence wording

If an account cannot attach but its fetched owner/game cloud row validates, offer a separate download of the cloud campaign and project. Re-fetch and check current owner, game and schema before export; no writes, token export, draft clearing or account activation. Preserve the original raw local recovery option. Keep logout disabled during pending editor changes even on asynchronous cloud status refresh. Correct discovery recall to describe the observed search exit rather than an inferred cause. IDs, XP and saved schema unchanged.

## v0.30.2 — legacy guest save backup and database gate

The previous Next/YAML prototype uses four explicitly known browser keys. On the same origin, guest settings now offer a local JSON backup of their exact raw strings, including malformed records. No automatic conversion of incompatible authored IDs, no XP claims, no mutation/deletion of old keys, and no read of auth/session or other storage keys. This is not cross-origin migration or an event-log import. The older event-log reports/YAML engine remain in Git history; replacement is intentional pending release review, not parity.

Dedicated Supabase migration `registered_game_save` applied 2026-12-26 (migration history version 20261226110157); existing rollback-only SQL suite passed, and subsequent counts confirmed zero users/profiles/saves, the registered-game guard active, and security advisors returned no findings. Real provider round trip and hosted browser validation remain pending.

## v0.30.3 — conflict adoption and pilot disclosure

Explicit cloud adoption validates the freshly fetched owner/game, revision and decoded snapshot before clearing the pending draft; refuses stale revisions, wrong owner, invalid payloads or a changed local record. Reuses the existing attachment and compare-before-clear handle, without a second storage read. No server write during adoption; subsequent edits still use server CAS. Sign-in copy clarifies optional accounts, cloud-stored profile/progress/saved notes and voluntary feedback. No migration, schema, secret, new dependency, asset or hosting change. Real OAuth, unsupported-draft repair, account deletion/operator workflow and hosted acceptance remain open.

## v0.30.4 — recovery from failed remembered sign-in

A failed remembered-session restore can trap a player behind Retry when the local auth record is malformed or the refresh request fails. Explicit local-only recovery captures the exact failed record in memory and compare-before-removes only that auth key under the existing Web Lock. A newer tab's record is refused, removal is verified, no draft/progress key is touched, and no network request or server revocation is claimed. The player can retry or explicitly forget the remembered sign-in and start a new sign-in. See Supabase sign-out semantics: https://supabase.com/docs/guides/auth/signout. No live Auth or database changes.

## v0.30.5 — explicit archive of unreadable pending account drafts

A verified same-owner, same-game cloud snapshot and an observed unreadable local draft are both required before offering a two-step archive action. The action re-fetches the cloud snapshot and compares the exact observed raw pending value. An owner/game/backend-scoped archive slot preserves the original bytes before removing the pending slot; no existing different archive is overwritten. Quota, denied removal, or observed concurrent changes stop recovery. The archived copy remains downloadable in the account dialog. The pending handle stays blocked until explicit Retry reattaches; no automatic cloud save, retry or guest import during quarantine. An existing different archive requires support/manual resolution; localStorage cannot provide cross-tab transactional CAS and a download is recommended before recovery. No DB schema or credential changes.

Remembered authentication: an expired-token rejection is not synonymous with successful removal of the old local record. A retained observed record keeps the recovery UI reachable; a different record is never offered for deletion.

## v0.30.6 — personal account portability and pilot deletion protocol

The account dialog offers an explicit JSON download of the authenticated account ID/email, whitelisted profile fields and the selected game's persisted campaign/project plus revision. Both reads use the existing authenticated owner-filtered port; invalid/mismatched/failed results abort without partial export. Missing rows are represented by null. No credential fields from the transport, guest data, unsynced local buffers, or other games are included; local backup remains a separate operation. The two server reads are not one transactional snapshot. A token refresh can occur under normal session rules. No new table, dependency or live service change.

### Closed-pilot operator deletion gate (procedure, not an executed deletion)

Before inviting any account-mode participant, the owner must designate an approved moderator and a private support channel, and test the procedure with a dedicated consenting test account. Never accept passwords, OAuth codes or tokens. The moderator verifies the requester's ownership using the approved authenticated channel and verified account ID (not a display name or email alone); obtain explicit confirmation of the specific account and scope. Inventory all records owned by that exact Auth user, including every game_saves row (not just the registered game) and the profile. Migration 20261224160927 intentionally preserves unsupported legacy game rows; hard deletion cascades to ALL game_saves for that owner, whereas the player JSON covers only the selected game. Offer the account JSON and separate local draft backup before deletion. For any omitted account-owned records, arrange and verify an agreed backup via the authorized operator or obtain explicit consent to the identified loss before proceeding. Stop if scope, backup or consent is uncertain; deletion is irreversible for server data. An authorized operator uses the dedicated ai-product-quest Supabase project only, finds the verified exact Auth user, and performs an explicitly approved **hard delete** of that user. Existing foreign-key cascades should remove profiles and game_saves; verify absence of the exact ID and that a separate control account is unaffected. Record only non-sensitive case ID, completion status and date. Verify old session requests fail; old access JWTs can remain valid until expiry, so do not promise immediate token revocation. Browser data, archived drafts and downloaded files do not disappear automatically; instruct the participant to sign out and clear only the game's site data if they choose (guest progress will also be removed by clearing all site data). Do not delete the participant's Google/GitHub/OpenAI account. Do not perform this procedure in a live project without specific deletion authorization. Self-service deletion, approved contact ownership and actual operator acceptance remain open.
