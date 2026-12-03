# Sprint 104 — G-27 semantic-marker cleanup and R8 guard coverage

Date: 2026-12-03. Follow-on layer to `sprint_104_truthful_runtime_metrics.md`.
Backlog rows: G-27 (remaining semantic markers), R7 (documentation truth),
R8 (secret/public-env guard coverage).

## Objective

Remove the remaining runtime paths that fabricate learner-facing content while
keeping legitimate test doubles, JSX `placeholder` props, mock-exam product
code and explicit provider labels. A generated question, transcript, roadmap or
explanation must never be recorded as verified evidence.

## Acceptance

1. The verified quiz path returns no question (`null` / empty batch /
   `success: false`) when generation fails; it does not serve a deterministic
   static question.
2. Speech capture returns `null` while speech-to-text is not integrated, and the
   study screen tells the learner instead of sending invented input to the
   tutor.
3. Study-roadmap and explanation generation return explicit failure / `null` on
   a reliability failure; no starter roadmap or canned explanation is returned
   as data.
4. Weakness-prediction confidence is derived from observed evidence coverage,
   not a fixed value. Intervention and learning-plan fields are bounded
   planning signals, not promised mastery percentages.
5. Comment wording matches behaviour: no "simulate"/"placeholder" claim where
   the code now performs a real, documented approximation.
6. The public-env guard scans the exported `dist/` bundle; both secret guards
   cover every shipped and repo directory.
7. Red controls are observed for each fail-closed change and for both guards.
   No test, matcher, threshold or budget is weakened.
8. STATUS, tracker, README and CHANGELOG agree with the verified code state.

## Completion record (2026-12-03)

Implemented on `feat/s104-g27-semantic-cleanup`:

- `lib/aiQuiz.ts` + `lib/quizProvider.ts`: `getStaticQuestion` removed;
  `getQuizQuestion` returns `null` and a failed batch returns `[]`. The live
  practice route already shows an explicit error / finishes the quiz.
- `lib/stt.ts` + `screens/tabs/study.tsx`: `startListening` returns `null`; the
  screen shows the new `voiceInputUnavailable` /
  `voiceInputUnavailableMessage` keys (en/sw/fr).
- `lib/api.ts`: failed roadmap generation returns `success: false` with no data;
  quiz fallback payload is empty and reported as failure. The stale
  `screens/self_directed/roadmap.tsx` caller now requires `res.success` before
  persisting a plan.
- `lib/ai.ts`: `generateExplanation` returns `null` on failure. All three
  callers already handle `null`.
- `lib/weaknessPredictionEngine.ts`: exported `calculatePredictionConfidence`
  derives confidence from mastery/performance/retention sample coverage and
  trend availability.
- `lib/interventionEngine.ts` + `lib/learningPlanEngine.ts` +
  `screens/shared/learning-dashboard.tsx`: `estimatedImprovement` is documented,
  bounded and rendered as a priority weight; the DB column name is unchanged.
- `lib/knowledgeGraphEngine.ts`: wording now describes the keyword/Title
  approximation honestly; the local path id clearly states when it is replaced
  by the governed DB UUID.
- `scripts/security/check_public_env_allowlist.mjs`: `dist` added to
  `CLIENT_DIRS`. `check_secret_exposure.mjs` header no longer claims a flag is
  required to scan `dist/`.

Red controls (source restored from `HEAD`, test re-run, fix restored):
`lib/aiQuiz.ts`, `lib/stt.ts`, `lib/ai.ts`, `lib/weaknessPredictionEngine.ts`
and `lib/api.ts` each failed the new/updated assertion on the old source and
passed after restore. Guard controls: a disallowed `EXPO_PUBLIC_*` name and fake
Anthropic-shaped key material placed in `dist/` each made their guard exit 1;
both guards exited 0 after removing the probe.

Full gate results are recorded in
`docs/evidence/sprint104-g27-semantic-cleanup.md`.

## Release

`v1.19.0` was cut from product commit `e074a8c` as annotated tag object
`88500c9`, pushed, verified via `git ls-remote` (peeled `e074a8c`) and published
as a non-draft GitHub release. Tagged SHA CI run `47057627482` passed build, RLS
matrix and real-stack e2e. `package.json` / `package-lock.json` / `app.json`
report `1.19.0`.

## Limits

G-27's reviewed runtime and semantic paths are closed. This is not a claim that
every historical `sprints/`, `audits/` or `docs/` artifact is marker-free;
historical records are intentionally left intact. Physical-device PWA install,
native touch/accessibility review, Android end-to-end proof, G-29 sw/fr text
expansion review and hosted/live AI proof remain owner- or device-gated.
