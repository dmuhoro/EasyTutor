# Sprint 114 — SWE B3+B5 (credential-free)

## 1. Goal

B3: SWE skill-graph edges + diagnostic bank following the math/physics bank
pattern into `runSubjectJourney` (`src/domain/swe/`: `skillGraph.ts`,
`diagnosticBank.ts`, `learningJourney.ts`), with tests; no new engine. B5
(credential-free): wire the picker/roadmap/quiz chain so SWE topics carry a
real canonical `topicId` (`routeTopicId`/`resolvedTopicId` into `QuizEngine` +
`addQuizScore`), local proof only. OUT: B4 packs content, hosted quiz-write,
Vercel live URL, device checks, any secret.

## 2. What was real before touching it

- `src/domain/learning/subjectJourney.ts` re-exports `runSubjectJourney` from
  `canonicalLearnerState.ts`; `findGaps`/`paths` live in
  `src/domain/learning/prerequisites.ts` (pure, deterministic). No new
  engine needed — B3 is fixtures only.
- Math/physics pattern: `<subject>/skillGraph.ts` (`*_SKILLS` +
  `*_PREREQ_EDGES`), `<subject>/diagnosticBank.ts` (bank + `score*`
  with 0.7 threshold, unknown items skipped), `<subject>/learningJourney.ts`
  (thin `run*Journey` over `runSubjectJourney`).
- Picker chain: `school-details.tsx` routed a course to the topics picker only
  for `automotiveUnitFor`; `topics.tsx` listed only `automotiveTopics`.
  `roadmap.tsx` and `quiz.tsx` are already generic — they forward
  `routeTopicId` and call `generateStudyRoadmap(topic, course, topicId)` /
  `addQuizScore(score, total, topic, course, resolvedTopicId)`. So B5 is two
  picker edits, not a new chain.
- `resolveTopicIdOrThrow` (UUID passthrough, else title+subject DB lookup,
  else throw) is the single write-path gate in `store/progressStore.ts` and
  `store/roadmapStore.ts`; the mock DB validates the FK the same way.

## 3. Changes

**B3 — new `src/domain/swe/` (mirrors math/physics):**
- `skillGraph.ts`: 8 `SWE_SKILLS`, 7 `SWE_PREREQ_EDGES` DAG
  (`programming_basics → control_flow_functions → {data_structures →
  algorithms, relational_sql, testing_review}`, `data_structures →
  rest_apis`, `programming_basics → git_workflows`).
- `diagnosticBank.ts`: 8 `SWE_DIAGNOSTIC_BANK` items (one per skill,
  `internally_authored`/`provisional`, short exact-match answers) +
  `scoreSweDiagnostic` (same 0.7 rule as math/physics).
- `learningJourney.ts`: `runSweJourney` over `runSubjectJourney`.

**B5 — picker/roadmap/quiz chain for SWE:**
- `screens/university/[course]/topics.tsx`: lists
  `[...automotiveTopics(course), ...sweTopics(course)]` (disjoint by
  `UNI-AUTO-*`/`UNI-SWE-*` prefix, no branch to drop a school); title falls
  back through `sweUnitFor`; SWE DRAFT badge via new `t('sweDraftBadge')`.
- `screens/university/school-details.tsx`: SWE courses route to the topics
  picker (`automotiveUnitFor(...) || sweUnitFor(...)`); SWE school DRAFT
  badge.
- `src/locales/{en,fr,sw}.json`: `sweDraftBadge` added to all three packs
  (parity gate requires identical key sets).

**Tests (local proof only, no hosted DB):**
- `tests/domain/swe.graph.test.ts` (acyclic, algorithms prereqs > 1) +
  `tests/domain/swe.journey.test.ts` (prereq recommendation, guided
  learning, determinism) — mirror math tests.
- `tests/flows/universitySwe.flow.test.ts`: derived `sweTopicId` persists
  on the `quiz_sessions` row; unresolved title rejects with the
  `was not found in the "UNI-SWE-PROGRAMMING" curriculum` error and writes
  nothing — mirror of the automotive flow test.
- `tests/screens/universitySweQuiz.test.tsx`: route `topicId` reaches both
  `QuizEngine` and `addQuizScore` — mirror of the automotive screen test.

## 4. Gates (this session)

- New suites 4/4 files, 8/8 tests pass; neighbors (automotive flow+screen,
  locale parity, math graph+journey, B2 lockstep) 7/7 files, 27/27 pass.
- `npm run typecheck`: 0 errors. `npm run lint`: 0 errors, 152 warnings
  (pre-existing; zero from new/touched files — verified per-file).
- `node scripts/architecture/validate_boundaries.js`: 0 violations.
- Full `npm test` / QA runner / web export: not run in this child (scoped
  gate per brief); parent gate run covers them before push.

## 5. Docs & commit

- Evidence: `docs/evidence/2026-12-08-swe-b3-b5.md`; `STATUS.md` +
  `CHANGELOG.md` updated.
- Commit `swe-b3-b5` (one concern); push blocked — remote denies anonymous
  write, no credentials in this environment (same as B2 `8631b6b`).

## 6. Still open (unchanged)

B4 packs content, B10 hosted quiz-write (owner-gated), on-device
verification, push of `8631b6b` + this commit (owner must push or supply
credentials).
