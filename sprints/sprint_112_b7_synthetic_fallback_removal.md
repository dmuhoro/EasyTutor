# Sprint 112 — B7: synthetic fallback removal

**Date:** 2026-12-08
**Unit:** B7 (integrity P0), first item after B1 in the recovery order.
**Spec:** [`docs/implementation/B7-synthetic-fallback-removal.md`](../docs/implementation/B7-synthetic-fallback-removal.md)
**Evidence:** [`docs/evidence/2026-12-08-b7-synthetic-fallback-removal.md`](../docs/evidence/2026-12-08-b7-synthetic-fallback-removal.md)

## Problem

`PipelineExecutor.execute` could return fabricated assessment content that the
UI rendered as genuine. Three private fallbacks survived the G-27 cleanup
(scoped to the `lib/` rail): `fallbackOutput` (`Offline … prepared for …`),
`fallbackQuestion` (`What is a primary concept related to …?`,
`correctIndex: 0`) and `fallbackSingleQuestion` (`Practice check: …`,
`correct: 0`). With retrieved chunks present but broken provider output, the
executor could hand the quiz screens a scoreable question with a predetermined
answer — a false-confidence violation of Constitution Article I.

## Change (net deletion)

- `src/intelligence/pipelines/pipelineExecutor.ts`
  - `text` falls back to `''`, never synthetic prose (`:150`).
  - `quiz_generation` stores the parsed array (possibly `[]`) and flags
    `notCovered` with an honest explanation (`:160-166`).
  - `quiz_question_generation` parse failure yields an honest uncovered result
    (`options: []`, `correct: -1`, `notCovered: true`) instead of a fabricated
    question (`:204-213`).
  - All three private fallback methods deleted.
- `lib/pipelineOutputs.ts` — new `readAnswerableQuizQuestionOutput` gate:
  rejects `notCovered: true` or fewer than two options (`:83`).
- `screens/tabs/quiz.tsx` — prefetch promotion uses that gate (`:204`), so an
  uncovered payload can never become the next displayed question.

The existing empty-retrieval guard and prompt-level gap guard are unchanged.

## Proof

- New `tests/flows/pipelineExecutor.failClosed.test.ts` (5 tests). The three
  fabrication controls were observed **RED** on the pre-fix tree
  (synthetic question / synthetic quiz array / `Offline … prepared` prose) and
  **GREEN** after. The two prefetch-promotion controls pass.
- Related flow suites stay green: 6 files / 27 tests.
- Full gate: typecheck 0 · lint 0 errors / 152 warnings · **155 files / 830
  tests** · boundaries 0 · ai-boundary PASS · i18n PASS · cycles 0 errors / 6
  documented orphans · QA all systems · build PASS · entry 441,256 / 450,000 B ·
  secret guards PASS.

## Honest scope

Source + test proven locally. No DB, migration or deployment change. Hosted
quiz-write (B10) and on-device verification remain blocked, owner-gated.

## Next unit

**B2** — Software Engineering taxonomy + stable-UUID seed under `UNI-SWE-*`
(per D1), then B3 → B4 → B5 → B6, B8/B9, B10.
