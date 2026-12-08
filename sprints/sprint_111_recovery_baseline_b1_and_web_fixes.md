# Sprint 111 — Recovery baseline: B1 hosted verification + v1.20.1 web fixes

**Date:** 2026-12-08
**Status:** DONE for the bounded unit (ET-00). Full local gate green; B1 production-verified; v1.20.1 released. B7 is the next unit and is **not** started here.
**Spec / plan:** [`docs/programmes/easytutor-recovery-backlog.md`](../docs/programmes/easytutor-recovery-backlog.md) (B1–B10, original audit definitions)
**Audit:** [`docs/audits/easytutor-2027-readiness-audit.md`](../docs/audits/easytutor-2027-readiness-audit.md)

## Why this sprint exists

The v1.20.0 automotive release was verified only locally; the tree was left
mid-release (docs said 1.20.1, `package.json` still 1.20.0, no tag), and a
separate agent (Muse) had attempted B1 hosted verification but was blocked by a
sandbox with no hosted token. This sprint closes the baseline so recovery work
starts from a clean, tagged, production-truthful state.

## Scope actually delivered (ET-00)

### Step B — B1 hosted canonical data, read-only (production-confirmed)

- `supabase migration list --remote` → `20261205`, `20261206`, `20261207` **applied** on `easytutor` (`iypolnvuwgdxzxviyxqr`).
- Public-read PostgREST (`subjects`/`topics` are `FOR SELECT USING (true)`), using the publishable anon key shipped in the deployed bundle — **no secret touched**:
  - `subjects` **16**, all `level=university`, all `UNI-AUTO-*`; **0 `sd-*`**
  - `topics` **47**, all under `UNI-AUTO-*` (column is `title`, not `name`)
  - `legacy_subjects` 8 / `legacy_topics` 13
- Owner read-only SQL (`pg_constraint`, cast to `regclass`): all five domain FKs reference canonical `subjects`/`topics`, not `legacy_*`.
- **Verdict: B1 data state is DONE — no repair write needed.** Evidence:
  [`docs/evidence/2026-12-07-b1-hosted-verification.md`](../docs/evidence/2026-12-07-b1-hosted-verification.md).

### Step A — v1.20.1 web fixes (real-browser defects)

- `screens/tabs/library.tsx` — web file picker was a detached `<input>` and never opened; now attached hidden and disposed on change/cancel.
- `components/Sheet.tsx` — panel had no `z-index`, so the `z-40` backdrop swallowed taps; now `zIndex: 50`. Regression test `tests/components/sheetStacking.test.tsx` observed failing with the fix removed.
- Dev-only Playwright proof `tests/e2e/automotiveFlow.demo.spec.ts` (+ `tests/e2e/fixtures/cooling-system.pdf`): real sign-up/RLS, automotive navigation to a canonical `topicId`, 15/15 quiz read back from `quiz_sessions`/`user_progress`, in-browser PDF → `USER_PRIVATE` chunks with no Storage upload. Evidence: [`docs/evidence/2026-12-07-web-verification-automotive.md`](../docs/evidence/2026-12-07-web-verification-automotive.md).

### Step C — Programme baseline

- B1–B10 backlog consolidated from the audit's original definitions (not the collapsed "B1–B7" relabel): [`docs/programmes/easytutor-recovery-backlog.md`](../docs/programmes/easytutor-recovery-backlog.md).
- **D1 decided:** Software Engineering is canonically `UNI-SWE-*` in the `university` portal, cross-linked to the `knowledge_explorer` free-form rail. Its seed is a future migration, never guessed.
- B1/B7 implementation specs committed under [`docs/implementation/`](../docs/implementation/).

## Gate (final tree, 2026-12-08)

`npm run typecheck` 0 · `npm run lint` 0 errors / 153 warnings · `npm test` **154 files / 825 tests** · boundaries **0** · `check:ai-boundary` PASS · `check:i18n` PASS · `lint:cycles` 0 errors / 6 documented orphans · `qa_runner` **All systems verified** · `npm run build` PASS · `perf:budget` **441,263 / 450,000 B gzip**, 44 route chunks · `guard:secrets` PASS.

## Honest blockers carried forward (not claimed)

- **Hosted quiz-write proof (B10):** needs a production test user (owner-gated). Local real-database write is proven; hosted is not.
- **On-device verification:** no Android device/emulator (`adb devices` empty).
- **Groq hosted functional proof (Layer 5 hosted leg):** needs an allowed origin/key in the real environment; local proof stubbed `ai-proxy` at the HTTP boundary and never claimed a hosted model call.
- **`sd-*` canonical rows:** none exist on hosted (confirmed 0); SWE seeding (B2) is the next domain expansion after B7.

## Next unit

**B7 — remove the synthetic assessment fallbacks** in
`src/intelligence/pipelines/pipelineExecutor.ts` (`fallbackOutput`,
`fallbackQuestion`, `fallbackSingleQuestion`), harden the quiz-tab prefetch to
check `notCovered`, with three red→green tests. Spec:
[`docs/implementation/B7-synthetic-fallback-removal.md`](../docs/implementation/B7-synthetic-fallback-removal.md).
