# Sprint 101 — daily German learning track (spec, no product code yet)

**Date:** 2026-11-29 · **Branch:** `feat/daily-german-learning` · **Base:** `main` `98d6bac`
(verified with `git rev-parse`; `STATUS.md:43` still quotes `7e2838d` and is stale by three
Sprint 100 commits). **Spec before code** per `AGENTS.md:9` and Constitution Art. VII.

## Owner request and settled scope

1. The product should be usable **daily to learn German** as a self-directed learner
   (Automotive Engineering graduate targeting a German Ausbildung by Aug 2027).
2. Confirmed choices: **German = learnable subject + pack** (not a UI locale); **daily
   loop + reminders in stages**; **pack + optional AI tutor explanation**.
3. The earlier request to know the Stitch state is answered in
   `docs/evidence/S101-blueprint-triage.md`: 17 live / 18 partial of 35, no parity claim.
4. External blueprint triage is in the same evidence file. Its stale/false premises are
   rejected; the accepted architecture is `docs/adr/ADR-011-german-language-track.md`.

**Explicitly not claimed:** B1/B2 fluency, exam success, visa eligibility, offline German
voice availability, any device walk, any tag/release, any readiness promotion.

## Real-path baseline (all citations verified by source inspection)

| Concern | Real insertion point |
|---|---|
| Subject identity | `constants/subjects.ts:1-6,17-32` (single source of truth); `constants/topics.ts:1-6,16-148`; derived `SUBJECTS_LIST` at `lib/subjects.ts:23-34`. |
| Portal | `src/domain/learning/portal.ts:8-14`: `self_directed` → `knowledge_explorer`. No new mode. |
| Content | `lib/curriculum/schema.ts:43-54`, `lib/curriculum/registry.ts:35-56`, `lib/curriculum/runtime.ts:21-23`; badge at `screens/high_school/[subject]/topics.tsx:36-40`. |
| Quiz grounding | `hooks/useOrchestration.ts:152-227`; `src/intelligence/pipelines/pipelineExecutor.ts:171-182` fails closed to `notCovered`. |
| Daily loop | `lib/spacedRepetitionEngine.ts:45-51,86-92,110-132`; Home at `screens/tabs/index.tsx:137-141,479-505`. |
| Governed writes | `src/infrastructure/database/index.ts:144-160`; `tableGovernance.ts:30-64`; RLS matrix + `tests/infrastructure/tableGovernance.test.ts:33-58`. |
| AI explanation | `lib/ai/reliability.ts`, `supabase/functions/ai-proxy/handler.ts:19-24` (200 calls/day cap). |
| Route/i18n/budgets | lazy wrapper pattern `app/tutor/session.tsx:1-12`; `src/locales/index.ts:3-34`; `check:i18n`; `perf-budget.json:3-6`. |

## Execution layers (one concern per commit; do not start a layer before the prior gate is green)

### L0 — Governance (this change)
- Write this spec, ADR-011, `docs/evidence/S101-blueprint-triage.md`, and update
  `STATUS.md` + `CHANGELOG.md`.
- **No product code. No gate claim:** `node_modules` is absent; `npm ci` is the first
  command of L1, and gates are only claimed after they are actually run.

### L1 — Subject identity and pack on a real path
- Add `sd-german` (`self_directed`) to `constants/subjects.ts` and German A1/CEFR topics to
  `constants/topics.ts`; confirm taxonomy prefix handling in
  `src/knowledge/taxonomies/index.ts:262-273` before adding any canonical ID.
- Add a validated German language pack consumed by a registry; keep `source_status`
  DRAFT/COMMUNITY. No `data/curriculum/` copy and no `OFFICIAL` claim.
- Red control: remove the subject or point the pack registry at a malformed pack and prove
  the resolving test fails; green after restore.
- Gate: `npm ci`, typecheck, lint, `npm test`, boundaries, `check:i18n`, `check:no-raw-hex`,
  `npm run build`, perf budgets. Update the exact test ratchet in the same change if a test
  is added.

### L2 — Daily loop and governed persistence
- Reuse `lib/spacedRepetitionEngine.ts`: German lexemes as `subtopic` retention profiles
  with `subjectId: 'sd-german'`; wire `recordReview` at the real drill submission boundary.
- Prove the governed upsert against the real table shape. `learning_retention_profiles`
  (`20260522_learning_retention_profiles.sql:5-35`) has a UUID `id` PK and no natural-key
  unique constraint; if an idempotent governed upsert cannot be proven, add a forward
  unique-constraint migration and verify with `supabase db reset --no-seed` (the real gate,
  not a grep). Never copy the legacy direct-Supabase calls at
  `lib/spacedRepetitionEngine.ts:180-183,209-211`.
- Red control: remove the governed write and prove the real submission test fails; green
  after restore. No silent local-only fallback.

### L3 — Lazy drill UI, tokens, i18n, tutor handoff
- `app/language/drill.tsx` lazy wrapper → `screens/language/LanguageDrillScreen.tsx`;
  word-bank, article-cloze, context-MCQ; tokens/primitives only; all strings through `t()`
  into `en`/`sw`/`fr`. Home quick action at `screens/tabs/index.tsx:255-262` routes to it.
- Extend `lib/tts.ts` with an explicit `de-DE` language option and a labelled fallback;
  do not claim offline voice playback.
- "Explain in Tutor" passes the learner's **own missed sentence** as a composer prefill to
  `/tutor/session`; it is never presented as a retrieved citation.
- Gate: route smoke count, `check:i18n`, `check:no-raw-hex`, entry/login budgets unchanged,
  a11y/e2e smoke, full gate.

### L4 — Optional AI explanation
- Only via `lib/ai/reliability.ts`; opt-in; on DAILY_LIMIT/RATE_LIMITED/offline, show the
  pack's `grammarNote` and an explicit source label. Never block core practice on AI.

### L5 — Reminders (separate, currently blocked)
- Native notification permission/scheduling needs a device and owner proof. Record as
  **BLOCKED (device + owner)**; no stub, no fake toggle, no capability claim.

### L6 — Docs and release
- README (including the stale "12 KCSE subjects" claim at `README.md:42` vs 14 in
  `constants/subjects.ts:17-32`), STATUS, CHANGELOG, sprint + evidence per change.
- Promotion only on a green CI run URL for the exact merged SHA. No tag/release without the
  owner's exact `TAG v1.17.0` instruction (`STATUS.md:58-59`).

## Non-negotiable acceptance

- Every new gate has an observed red control and a green control; no threshold, matcher,
  timeout, budget or test is weakened to go green.
- Proof exercises the real governed submission/query path, not a helper only tests use.
- No secret, token, learner datum or live credential in chat, fixtures, evidence or commits.
- If a layer exposes a real budget/governance failure, stop and report; do not tune the gate.

## Handover format for each layer

**SAFE NOW** (command/run URL and exactly what it covers) · **BLOCKED** (owner/device/action)
· **NOT CLAIMED** · before/after gate numbers.
