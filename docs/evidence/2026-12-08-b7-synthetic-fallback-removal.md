# B7 — Synthetic fallback removal: evidence

**Date:** 2026-12-08
**Unit:** B7 (integrity P0) — kill fabricated assessment/lesson fallbacks in the
governed pipeline executor.
**Spec:** [`docs/implementation/B7-synthetic-fallback-removal.md`](../implementation/B7-synthetic-fallback-removal.md)
**Sprint record:** [`sprints/sprint_112_b7_synthetic_fallback_removal.md`](../../sprints/sprint_112_b7_synthetic_fallback_removal.md)

## Claim classification

- **Source + test proven (local):** the three synthetic fallbacks are deleted,
  and the three red→green controls in the spec now pass.
- **Production / hosted:** not claimed by this unit. No database, migration or
  deployment change. Hosted quiz-write remains blocked (B10, owner-gated).
- **On-device:** not claimed (no device attached).

## Real boundary (cited)

- `src/intelligence/pipelines/pipelineExecutor.ts:150` — provider `text` is now
  `aiResponse.text || ''`; empty text stays empty.
- `src/intelligence/pipelines/pipelineExecutor.ts:160-166` —
  `quiz_generation` stores the parsed array (possibly `[]`) and flags
  `notCovered` + an honest explanation instead of injecting a synthetic question.
- `src/intelligence/pipelines/pipelineExecutor.ts:204-213` —
  `quiz_question_generation` replaces the old `fallbackSingleQuestion` with an
  honest uncovered result (`options: []`, `correct: -1`, `notCovered: true`).
- `screens/tabs/quiz.tsx:204` — the prefetch promotion path uses
  `readAnswerableQuizQuestionOutput`, so a `notCovered`/optionless payload can
  never be promoted to `nextQuestionData`.
- `lib/pipelineOutputs.ts:83` — the promotion gate itself (rejects
  `notCovered: true` and fewer than two options).
- Grep-clean: `fallbackOutput`, `fallbackQuestion`, `fallbackSingleQuestion`,
  `Offline … prepared for`, `primary concept related to`, `Practice check` — 0
  matches under `src/`, `screens/`, `lib/`.

The `chunks.length === 0` honesty guard (`:214-222`) and the prompt-level gap
guard (`buildPrompt`, `:72-82`) are unchanged.

## Red → green proof

New suite: `tests/flows/pipelineExecutor.failClosed.test.ts` (5 tests).

Before the fix (helper added only so the import resolves), the three
fabrication controls were observed **RED**:

```
FAIL  quiz_question_generation with retrieved chunks and unparseable AI text never fabricates a question
FAIL  quiz_generation with empty AI text returns no questions, never a synthetic one
      + [{ correctIndex: 0, options: ["Core principles", ...],
           question: "What is a primary concept related to ALG-001?" }]
FAIL  any lesson-generation kind with empty AI text never returns fabricated prose
      expected 'Offline lesson generation prepared fo…' to be ''
Tests  3 failed | 2 passed (5)
```

The two prefetch-promotion controls (not-covered rejected, grounded accepted)
passed against the new helper.

After the fix:

```
Test Files  1 passed (1)
Tests       5 passed (5)
```

Related suites (regression, unchanged assertions): `quiz.wrongAnswers.test.ts`,
`quiz.wrongAnswers.noOllama.test.ts`, `automotive.flow.test.ts`,
`ai.failClosed.test.ts`, `ai.quiz.test.ts`, `orchestration.contract.test.ts` —
6 files / 27 tests passed.

## Full gate (tree pushed by this unit)

| Gate | Result |
| --- | --- |
| `npm run typecheck` | 0 errors |
| `npm run lint` | 0 errors / 152 warnings (was 153; one `any` cast removed) |
| `npm test` | **155 files / 830 tests** (was 154 / 825) |
| boundaries | 0 violations |
| `check:ai-boundary` | PASS |
| `check:i18n` | PASS (84 screens, 0 literals) |
| `lint:cycles` | 0 errors / 6 documented orphans |
| `qa_runner` | All systems verified |
| `npm run build` | PASS (web export) |
| `perf:budget` | entry 441,256 B gzip / 1,676,488 B raw; 44 route chunks — PASS |
| `guard:secrets` | PASS (630 files) |

## Residual risk / follow-ups (not silently dropped)

- `correctIndex/correct: 0` fabricated answers from earlier local runs may exist
  in local `quiz_sessions`/`user_progress`. No hosted impact (hosted writes were
  blocked); no data rewrite proposed here.
- `quiz_generation` (`assembleQuiz`) still has no live screen caller; it is
  covered by tests and now fails closed if it is wired later.
- `roadmap` output never had `days` parsed from `text`; that is a pre-existing
  gap outside B7's scope and is **not** claimed as fixed.
