# Sprint 126 — Canonical Mathematics seed + fail-closed quiz/progress writes

**Date:** 2026-12-22
**Scope:** the first failure on the singular hosted learner journey
(signup → onboarding → tutor reply → Mathematics quiz → progress persists after
re-login). One slice, sequential layers, no UI polish or new features.

## Corrections to the earlier report (fail closed)

1. **Hosted canonical data is not empty.** `STATUS.md:567-578` and
   `docs/evidence/2026-12-07-b1-hosted-verification.md` record production-confirmed
   16 `UNI-AUTO-*` subjects / 47 topics (university); `2026-12-10-swe-hosted-seed-verification.md`
   adds 12 `UNI-SWE-*` subjects / 36 topics. The Mathematics failure is that
   `hs-math` and its six topics are **0 on hosted**, while `quiz_sessions.topic_id`
   and `user_progress.topic_id` have FKs to `topics(id)`.
2. **Software Factory is not an EasyTutor delivery path.**
   `ops-chamber/contracts/job-offer.v1.schema.json:70-79` pins `target.repo` to
   const `"Software-Factory"` and `integration/*` only; `guidedIntakeService.ts`
   compiles a task document and has no EasyTutor executor. The chamber contract
   is **not widened**. This slice is built directly in `easytutor`.
3. **Branch protection on `main` is absent** in both `dmuhoro/easytutor` and
   `dmuhoro/Software-Factory` (`gh api .../branches/main/protection` → 404).

Correction to the previous trace: `resolveTopicIdOrThrow` is **not** dead code —
it is already called in `store/progressStore.ts`, `store/roadmapStore.ts`,
`services/syncEngine.ts`, `hooks/useTopicProgress.ts` and
`src/intelligence/orchestrator/learningOrchestrator.ts`. The real gap was that
it could not map local `hs-math:algebra` IDs back to canonical titles, and that
`lib/quizProvider.ts` and `lib/progress.ts` bypassed it and swallowed DB errors.

## Layer 1 — Fail-closed write boundary (code)

Red control first: `tests/flows/quizProgressWriteBoundary.test.ts` against
`mockSupabase` (which enforces the `topics(id)` UUID FK) → **7 failed / 1 passed**
(`docs/evidence/S126-write-boundary-red.txt`). The one passing test is the
negative control asserting `resolveTopicIdOrThrow` refuses an unresolvable topic.

Fix at the real boundary:
- `lib/resolveTopicId.ts`: local curriculum IDs (`hs-math:algebra`) map through
  `constants/topics.ts` to their canonical title before the DB lookup; DB stays
  the sole source of the canonical UUID. Added `canonicalTopicId(subjectId, title)`
  for lockstep with the seed migration.
- `lib/quizProvider.ts`: `getQuizBatch` calls `resolveTopicIdOrThrow` before
  `governedWrite('quiz_sessions')`, writes the resolved canonical UUID, and
  propagates persistence failure instead of `[FALLBACK]` `console.warn`.
  In-memory cache is set only after durable persistence succeeds.
- `lib/progress.ts`: `recordProgress` resolves the canonical UUID before any
  read or write, uses it for the progress lookup, insert and upsert, and throws
  an explicit `[DB WRITE FAILURE]` on read/insert/upsert failure instead of
  logging and returning. The old "never silently dropped" comment is removed
  because the code now actually enforces it.
- `components/QuizEngine.tsx`: `recordProgress` rejection surfaces the visible
  error state; XP is awarded only after the progress row is durable; next-batch
  `getQuizBatch` errors surface explicitly instead of an unhandled rejection.
- `tests/flows/b8.facadeMigration.test.ts`: mock now exports the real
  `resolveTopicIdOrThrow`, and the read-failure control was **strengthened** to
  assert both no write and an explicit `[DB WRITE FAILURE]` rejection.

Green: targeted suite **30/30** (`docs/evidence/S126-write-boundary-green.txt`),
full `npm test` **177 files / 957 tests** on this branch (`d614de6` +
Sprint 126), `npm run typecheck` 0 errors, `npm run lint` 0 errors,
architecture boundaries 0, i18n/no-raw-hex/secrets/AI boundary/readiness
gates PASS. (In the local working tree that also carries separate uncommitted
Sprint 125 desktop work, the same fixes measured 176 files / 960 tests.)

## Layer 2 — Data slice D13/D1 (canonical `hs-math` seed)

Red control first: `tests/knowledge/hsMathCurriculum.test.ts` →
**2 failed / 2 passed** because `supabase/migrations/20261222_hs_math_curriculum_seed.sql`
did not exist (`docs/evidence/S126-hs-math-seed-red.txt`).

Additive, transactional, idempotent migration seeds `hs-math` (Mathematics,
`high_school`, `KICD/MAT/001`) and six KCSE topics with deterministic UUIDs
from `canonicalTopicId('hs-math', title)` (`stableHashId`), plus the unique
`(subject_id, title)` index. Lockstep test
**4/4** (`docs/evidence/S126-hs-math-seed-green.txt`) proves constants, resolver
and migration agree, including every subtopic title and derived UUID.

**Application to hosted production (owner gates 3 & 4 PASS, 2026-12-23).**
`supabase migration list --remote` initially failed with
`DbConfigLoginRoleStatusError ... 28P01: password authentication failed for user "supabase_admin"`.
No credentials were read, guessed, or pasted. After Daniel rotated the exposed
Supabase DB password and ran `supabase migration up --remote --yes`, the
migration applied cleanly (`Applying migration 20261222_hs_math_curriculum_seed.sql...
Remote database is up to date.`). Read-only verification on production
`iypolnvuwgdxzxviyxqr` confirmed `subjects(id='hs-math') = 1`,
`topics(subject_id='hs-math') = 6`, and all six UUIDs byte-matching
`canonicalTopicId('hs-math', title)` in `sort_order` 1–6 with
`form_level = 'KCSE Syllabus'`; three DRAFT `UNI-AUTO-ENGINEERING-MATHEMATICS`
topics remain intact.

## Layer 3 — PR #123 CI failures fixed at the real boundary

PR #123 (`ab93857`) exposed two latent defects that the pre-Sprint-126 fallback
had hidden, plus one timing-dependent navigation defect:

1. **Multi-row PostgREST write (`executeGovernedWrite`):** `.insert(rows).select().single()`
   returned `406 Cannot coerce the result to a single JSON object` on the 5-row
   `quiz_sessions` insert in `getQuizBatch`. Fixed by using `.select()` for array
   payloads and keeping `.single()` only for single-row mutations.
   Red control `tests/infrastructure/governedWrites.multiRow.test.ts` (PostgREST-
   faithful builder): **2 failed / 2 passed** → **16/16** with neighbouring
   boundary and seed tests (`docs/evidence/S126-ci-fix-red.txt`).
2. **Entry budget (`lib/resolveTopicId.ts`):** static import of the 39 KB
   `constants/topics.ts` pushed the web entry chunk over the frozen
   450,000 B gzip budget (`453,429 B` in CI). Fixed with a dynamic
   `await import('../constants/topics')` inside the local-ID title mapper;
   `npm run build && node scripts/perf/check-entry-budget.js` PASS
   (**444,839 B** gzip / 450,000 B, 1,691,855 B raw / 1,750,000 B, 45 route
   chunks). No budget, timeout, or threshold was raised.
3. **Roadmap feedback modal over the quiz (`screens/university/[course]/roadmap.tsx`):**
   the roadmap schedules `setShowFeedback(true)` 4 s after generation and stays
   mounted when the learner opens the quiz tab; on web its `Modal` renders a
   global dialog that intercepts `Next Question`. Scoped `isVisible` to
   `showFeedback && isFocused` via `useFocusEffect` and cleared the pending
   timer on blur/unmount. Also strengthened the e2e cache assertion in
   `tests/e2e/automotiveFlow.demo.spec.ts` to require durable `ai_generated`
   rows (fail-closed contract). `tests/smoke/routes.smoke.test.tsx` gained the
   faithful `useFocusEffect` expo-router mock (RED 48/49 → GREEN 49/49) so the
   real roadmap screen still mounts in hermetic smoke.

## Still open (honest handover)

- PR #123 CI checks + merge (owner: Daniel); no tag, release, or Linear
  `CI-verified`/`Hosted-verified` label for this slice.
- Gate 5: one clearly non-Daniel production test learner (owner: Daniel).
- Gate 6 hosted reachability from both hosts: `*.vercel.app` edge TCP 443
  times out (`npm run smoke:live` FAIL) — test from a different network/ISP.
- Hosted B10 learner journey and `D05` live hosted AI remain unverified;
  `mockSupabase` FK equivalence to hosted Postgres is still UNVERIFIED.
- No claim of release, tag, hosted verification, or paying users for this slice.
