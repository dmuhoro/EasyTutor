# B7 — Synthetic Fallback Removal in `pipelineExecutor.ts` (spec, no execution)

**Status:** IMPLEMENTED — shipped in v1.20.2 (2026-12-08). Red→green controls,
full gate and evidence: [`docs/evidence/2026-12-08-b7-synthetic-fallback-removal.md`](../evidence/2026-12-08-b7-synthetic-fallback-removal.md).
**Scope:** `src/intelligence/pipelines/pipelineExecutor.ts` (`:14-22` kinds, `:117-243` execute, `:245-270` fallbacks).

## 1. Problem statement

`PipelineExecutor.execute` can return fabricated assessment content that the UI renders as genuine. Three private fallbacks exist: `fallbackOutput` (`:245-247`, "Offline … prepared for …"), `fallbackQuestion` (`:249-256`, generic "primary concept related to …", `correctIndex: 0`), `fallbackSingleQuestion` (`:258-270`, generic "Practice check …", `correct: 0`). The G-27 semantic cleanup (Sprint 104) claims fabricated fallbacks are gone, but these three survive — a direct contradiction on one file.

## 2. Evidence and affected files (all read, confirmed)

- Activation conditions (current code):
  - `:148` — ANY kind: `text: aiResponse.text || this.fallbackOutput(request)` — empty AI text yields synthetic prose for `lesson_generation`, `mastery_remediation`, `roadmap_adaptation`, etc.
  - `:154-157` — `quiz_generation`: unparseable/empty AI array yields `[this.fallbackQuestion(...)]` — a scored question with a predetermined correct answer. No `chunks.length === 0` guard on this branch (unlike `:201-209`).
  - `:194-196` — `quiz_question_generation`: unparseable AI yields `fallbackSingleQuestion(...)` BEFORE the honesty guard; the `:201-209` guard only overwrites it when `chunks.length === 0`. So retrieved-chunks-present + bad AI output = fabricated question with `correct: 0`, `notCovered` undefined → both live screens treat it as a REAL question.
- Live reachability (confirmed by caller trace):
  - `quiz_question_generation` IS live: `screens/tabs/quiz.tsx:122-139` and `screens/practice/index.tsx:111-134` call `useQuizQuestionGeneration().generateQuizQuestion` → `learningOrchestrator.generateQuizQuestion` → `executeSingle('quiz_question_generation')`. `practice` checks `notCovered === true` (`:121`) and empty options (`:114`); `tabs/quiz` checks `notCovered` (`:125`) but its prefetch path (`:194-215`) renders prefetched output WITHOUT a `notCovered` check — a fabricated prefetch question would display as genuine.
  - `quiz_generation` (`assembleQuiz`, `hooks/useOrchestration.ts:126-138` via `learningOrchestrator.assembleQuiz :39-41`) has ZERO UI callers (grep over hooks/screens/app/components found only the definition) — currently unreachable from screens, but reachable via the orchestrator API and covered by tests, so the synthetic branch is live code, not dead code.
  - `lesson_generation` / `generateRoadmap` reachable via `useLessonGeneration` / `useRoadmapGeneration` (`roadmap.tsx:16`, `roadmaps/create.tsx:10`); their `text` falls back to `fallbackOutput` prose on empty AI text.
- Existing tests (none cover the synthetic branches as red):
  - `tests/flows/quiz.wrongAnswers.noOllama.test.ts:74` proves `chunks==0 → notCovered` (guard path only).
  - `tests/flows/automotive.flow.test.ts:100-123` proves `notCovered` when notes absent (guard path only).
  - No test feeds retrieved-chunks + broken AI text and asserts NO fabricated question — the gap that lets `:156`/`:195` survive.
- G-27 claim: `docs/evidence/sprint104-g27-semantic-cleanup.md:10-25` closed `aiQuiz`/`stt`/`api`/`ai` fallbacks with red/green controls — `pipelineExecutor.ts` was never in its file list. The audit's "DONE" was scoped to the live `lib/` rail; the executor rail was missed.

## 3. Root cause

Two rails generate quizzes: the live `lib/quizProvider.getQuizBatch` (fail-closed, `[]` on failure) and the orchestrator `PipelineExecutor` (fail-open fallbacks). G-27 cleaned only the `lib/` rail. The executor predates the fail-closed contract and keeps "never return empty" fallbacks that predate Constitution Article I.

## 4. Proposed minimal change (after approval)

1. `quiz_generation` (`:154-157`): return `output.questions = questions` (possibly `[]`) and add an explicit `output.notCovered = chunks.length === 0 || questions.length === 0`-style signal per `PipelineOutput` extension — never `[fallbackQuestion()]`. Delete `fallbackQuestion`.
2. `quiz_question_generation` (`:194-196`): replace with an explicit uncovered result (`question: 'This topic is not covered…'`-style honest message OR empty-options + `notCovered: true`, matching the `:202-208` shape) whenever parsing fails OR AI text is empty. Delete `fallbackSingleQuestion`.
3. `text` (`:148`): `text: aiResponse.text || ''` plus surface the failure to the caller (throw a typed `QuizGenerationError`/`LessonGenerationError` OR return `{ ok: false }` per the file's `PipelineResult` contract — decision at implementation; callers `useOrchestration` already surface thrown errors via `friendlyQuizError`). Delete `fallbackOutput`.
4. Prefetch hardening (`screens/tabs/quiz.tsx:200-210`): add the same `notCovered` check the initial path has, so a dishonest payload can never slip in via prefetch.
5. Keep the `:201-209` chunks guard and the `:67-95` prompt honesty guard untouched.

## 5. Database and application risks

- No DB change. Behaviour change: screens that previously always received a question will now receive empty/`notCovered`/thrown errors on provider failure — both live screens already handle these states (`practice :114-125`, `tabs/quiz :124-153`), but any unhandled consumer of `assembleQuiz`/`generateLesson` output `text` must be checked for `''` handling.
- `correctIndex/correct: 0` fabricated answers may already be recorded in `quiz_sessions`/`user_progress` from local runs — no hosted impact (hosted writes blocked per B1); flag in evidence, no data rewrite proposed.
- Deleting private methods breaks any test importing them (none found — verify at implementation).

## 6. Files expected to change

- `src/intelligence/pipelines/pipelineExecutor.ts` (the fix; net deletion).
- `screens/tabs/quiz.tsx` (prefetch `notCovered` check).
- NEW/EXTENDED tests: `tests/flows/pipelineExecutor.failClosed.test.ts` (or extend `quiz.wrongAnswers.noOllama` + `automotive.flow`): chunks-present + broken AI text → no fabricated question; `quiz_generation` empty AI → `[]`, never fallback text; empty AI text → `''`/throw, never "Offline … prepared".
- `STATUS.md` + `CHANGELOG.md` + dated `docs/evidence/` entry per repo process.

## 7. Tests and verification commands

- New red/green (must be observed red before fix, green after):
  1. `quiz_question_generation`, chunks present + `aiRouter` stub returning `''`/garbage → expect `notCovered === true` (or empty options), and `output.question` NOT containing "Practice check".
  2. `quiz_generation`, AI stub returning `''` → expect `questions` `[]` (length 0), never "primary concept related to".
  3. Any kind, AI stub returning `''` → expect `text === ''` or a thrown typed error, never /Offline .* prepared for/.
  4. Prefetch path: feed a `notCovered` payload through `preFetchNext` logic → expect it is NOT promoted to `nextQuestionData`.
- Existing suites must stay green: `tests/flows/quiz.wrongAnswers*.test.ts`, `tests/flows/automotive.flow.test.ts`, `tests/flows/ai.failClosed.test.ts`, `tests/flows/ai.quiz.test.ts`.
- Gates: `npm run typecheck` (0), `npm run lint` (0 errors), `node scripts/architecture/validate_boundaries.js` (0), targeted vitest files, then full `npm test` + `node scripts/qa/qa_runner.js` + `npm run build` before any push.

## 8. Rollback strategy

Single-commit change, net deletion — rollback = `git revert` the commit. No migration, no data change, no config change. If a screen regresses on empty output, fix the screen's empty-state (already present on both live screens), not the executor.

## 9. Acceptance criteria

- [ ] No `fallbackOutput`/`fallbackQuestion`/`fallbackSingleQuestion` (or equivalents) anywhere in `src/` — grep-clean.
- [ ] All three new tests observed RED on the current tree, GREEN after the fix (record outputs).
- [ ] `quiz_question_generation` with chunks + broken AI → honest uncovered result, never a scored question.
- [ ] `quiz_generation` with broken AI → `[]`, never a synthetic question.
- [ ] Both live screens (`tabs/quiz`, `practice`) show error/`notCovered` states on failure, verified by test or real-stack run — never a fabricated question.
- [ ] Full local gate green (typecheck/lint/tests/boundaries/QA/export); no budget/threshold changed.

## 10. Human approvals required

- Daniel: approve the fail-closed UX wording (error vs `notCovered` copy on `quiz_generation` empty path — spec proposes `[]` + caller error state; confirm this matches product intent for the never-yet-wired `assembleQuiz` surface).
- No Supabase/database approval needed (no DB change). No secret or deployment approval needed.
