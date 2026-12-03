# Sprint 104 — G-27 semantic-marker cleanup evidence

Date: 2026-12-03  
Scope: remaining fabricated AI/quiz/roadmap/voice/planning fallbacks, R8 guard
coverage, and R7 documentation reconciliation.  
Working tree: `feat/s104-g27-semantic-cleanup` based on `main` `773d692`.
Results are local to this worktree and are not a CI claim until a pushed run
exists.

## Behaviour closed

- `lib/aiQuiz.ts`: `getStaticQuestion` removed. `getQuizQuestion` returns
  `null` on failure; `lib/quizProvider.ts` returns `[]` for a failed batch. The
  live practice route already surfaces an explicit error or finishes.
- `lib/stt.ts`: `startListening` returns `null`; `screens/tabs/study.tsx` shows
  the new `voiceInputUnavailable` / `voiceInputUnavailableMessage` keys
  (en/sw/fr) instead of sending a scripted transcript.
- `lib/api.ts`: `generateStudyRoadmap` returns `success: false` with no data on
  reliability failure; `generateQuizQuestion` returns `success: false` with no
  data instead of a starter question. `screens/self_directed/roadmap.tsx` now
  requires `res.success` before persisting a plan and no longer advertises a
  placeholder roadmap.
- `lib/ai.ts`: `generateExplanation` returns `null`; all callers
  (`lib/voiceTutor.ts`, `lib/adaptive.ts`, `components/QuizEngine.tsx`) already
  handle the absence.
- `lib/weaknessPredictionEngine.ts`: exported
  `calculatePredictionConfidence` derives confidence from the share of
  available evidence sources instead of a fixed `90`.
- `lib/interventionEngine.ts`: `estimatedImprovement` is a documented,
  bounded 0–40 planning weight; `estimateLearningImpact` is clamped 0–100.
  `buildActionPlan` labels it "Planning weight" rather than "Estimated
  improvement". The `learning_interventions.estimated_improvement` DB column is
  unchanged.
- `lib/learningPlanEngine.ts`: duration derives from the bounded weight in a
  10–30 minute band; recovery-plan wording describes a heuristic instead of a
  placeholder.
- `screens/shared/learning-dashboard.tsx`: shows the priority score with the
  `Priority` label instead of `+X% expected`.
- `lib/knowledgeGraphEngine.ts`: keyword/interest matching and title-based
  mastery matching are described as approximations; the local path id is
  labelled as local until the governed insert returns the DB UUID.
- `scripts/security/check_public_env_allowlist.mjs`: `dist` added to
  `CLIENT_DIRS`. `check_secret_exposure.mjs`: `--include-dist` header wording
  corrected; `dist/` is always scanned.

## Tests added/updated

- `tests/weaknessPrediction.confidence.test.ts` — zero evidence ⇒ 0, partial
  coverage ⇒ 25, full coverage ⇒ 100, never the retired 90.
- `tests/interventionEngine.test.ts` — planning weight bounded at 40; impact
  score clamped at 100.
- `tests/flows/ai.failClosed.test.ts` — failed explanation/quiz generation
  returns no fabricated data; a previously validated cached quiz question is
  replayed and labelled `cache`.
- Updated `tests/flows/ai.quiz.test.ts`, `tests/flows/voice.tutor.test.ts`,
  `tests/flows/ollama.offline.test.ts` to assert fail-closed behaviour.
- `tests/locales.coverage.test.ts` gets an explicit 30 s budget for the
  TypeScript AST scan of 80+ screens; assertions are unchanged. The 5 s default
  timed out only when the full 141-file suite ran in parallel.

## Red / green controls

| Source restored from `HEAD` | Observed before fix | After restore |
| --- | --- | --- |
| `lib/aiQuiz.ts` | `getQuizQuestion` returned a fabricated question, assertion `toBeNull()` failed | PASS |
| `lib/stt.ts` | returned the scripted transcript, `toBeNull()` failed | PASS |
| `lib/ai.ts` | returned the canned offline explanation / `''`, null assertion failed | PASS |
| `lib/weaknessPredictionEngine.ts` | `calculatePredictionConfidence` did not exist; 3 assertions failed | PASS |
| `lib/api.ts` | returned the starter roadmap and starter quiz, no-data assertions failed | PASS |

Guard controls (probe file removed immediately after each run):

| Probe | Guard | Red | Green |
| --- | --- | --- | --- |
| `EXPO_PUBLIC_NOT_ALLOWED_PROBE` in `dist/` | `check_public_env_allowlist.mjs` | exit 1, names `dist/__guard_probe.js` | exit 0 |
| Anthropic-shaped fake key in `dist/` | `check_secret_exposure.mjs` | exit 1, reports `Anthropic key -> dist/__guard_probe.js` | exit 0 |

Both guards print only the rule and location, never a matched value.

## Full gate

| Command | Result |
| --- | --- |
| `npm run typecheck` | PASS — 0 errors |
| `npm run lint` | PASS — 0 errors / 0 warnings |
| `npm test` | PASS — 141 files / 768 tests |
| `node scripts/architecture/validate_boundaries.js` | PASS — 0 violations |
| `npm run lint:cycles` | PASS — 0 errors, 6 documented orphan warnings, 369 modules |
| `node scripts/security/check_secret_exposure.mjs` | PASS — 600 files scanned |
| `node scripts/security/check_public_env_allowlist.mjs` | PASS — 2 names allowlisted |
| `node scripts/qa/qa_runner.js` | PASS — all systems verified (flow suite repeated 141/768) |
| `npm run build` | PASS — Expo web export + PWA injection |
| `npm run perf:budget` | PASS — entry gzip 447,930 / 450,000 B; raw 1,696,832 / 1,750,000 B; 42 route chunks |
| `npm run perf:login-route` | PASS — 675,656 / 733,000 B transferred @ 390 px |

## Release closeout

- Product commit on `main`: `e074a8c406ae3502fa9990179ec2c2fc62e4494b`.
- Annotated tag: `v1.19.0` → tag object
  `88500c9444d6e977eea0099095bdc6febabb7a4b`, peeled `e074a8c`.
- Remote verification: `git ls-remote origin refs/tags/v1.19.0` and
  `refs/tags/v1.19.0^{}` returned exactly those two SHAs.
- CI on the tagged SHA: run `47057627482`, `success` — build, RLS matrix and
  real-stack e2e jobs all passed.
- GitHub release: non-draft, non-prerelease
  `https://github.com/dmuhoro/EasyTutor/releases/tag/v1.19.0`.
- `package.json`, `package-lock.json` and `app.json` all report `1.19.0`.

## Limits

- No physical-device PWA install, native touch/accessibility walkthrough, or
  Android end-to-end run was performed; those remain device/owner-gated.
- G-29 sw/fr text expansion review remains Daniel's.
- No hosted/live AI call was made; the verified local paths fail closed offline.
- Historical audit/sprint artifacts were not rewritten; they are records, not
  current capability claims.
- No secret value was read, printed, or committed.
