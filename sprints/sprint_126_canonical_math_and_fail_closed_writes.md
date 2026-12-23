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

**Application to hosted production is BLOCKED on owner credentials (owner: Daniel).**
`supabase migration list --remote` against the linked production project
`iypolnvuwgdxzxviyxqr` failed with
`DbConfigLoginRoleStatusError ... 28P01: password authentication failed for user "supabase_admin"`.
No credentials were read, guessed, or pasted; no remote migration or seed was
applied. After rotating the exposed Supabase password, Daniel applies:

```bash
cd /home/daniel-muhoro/workspace/projects/easytutor
supabase link --project-ref iypolnvuwgdxzxviyxqr
supabase migration up --remote
```

Then verify read-only canonical counts (`subjects` where `id='hs-math'` = 1;
`topics` where `subject_id='hs-math'` = 6) and run the hosted B10 learner smoke.

## Still open (honest handover)

- Hosted reachability from this host: `npm run smoke:live` FAIL (`fetch failed`
  on `/`, `/login`, `/manifest.json`; Vercel origin timeouts) — owner/network.
- Hosted B10 learner journey with a production test user cannot run until the
  migration is applied and the origin is reachable; `D05` live hosted AI
  remains unverified.
- No claim of release, tag, hosted verification, or paying users for this slice.
