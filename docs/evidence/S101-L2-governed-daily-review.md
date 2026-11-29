# Sprint 101 L2 — German daily review on the governed SRS path

**Date:** 2026-11-29 · **Commit scope:** one concern — daily review adapter + governed persistence.
**Branch:** `feat/daily-german-learning`, base `c145236`.

## What changed

- `src/domain/language/runtime.ts`: pack-backed lexeme→unit/challenge lookups; unknown IDs fail closed.
- `lib/germanReview.ts`: adapter that reuses the shipped `spacedRepetitionEngine` and the single
  `learning_retention_profiles` table. It seeds one profile per pack lexeme, keeps profiles and
  write queue in AsyncStorage, applies correct/incorrect stage outcomes, computes streaks from
  the existing `profiles` fields, and drains queued writes only through `Database.governedWrite`.
- `supabase/migrations/20261129_german_retention_natural_key.sql`: idempotent natural key
  `(user_id, subject_id, topic_id, subtopic_id, level)` for stable governed upserts. No new table,
  no RLS change, no second SRS or streak table.
- `tests/flows/germanDailyReview.flow.test.ts`: six tests covering pack seeding, due selection,
  correct/incorrect stage logic, conservative streak calculation, governed-write payload and
  failure retention, and fail-closed unknown owner/challenge.
- `AGENTS.md` / `.github/workflows/ci.yml`: exact suite ratchet moved to **123 files / 659 tests**.

## Red → green control

- **RED:** temporarily bypassed `Database.governedWrite` in `flushGermanReviewQueue`; the
  governed-write flow test failed two assertions (`Number of calls: 0`, `expected [] to have a
  length of 1`), proving the test exercises the real write boundary.
- **GREEN:** restored the governed write; targeted file passed 6/6 and the full suite passed
  659/659.

## Database proof (local Supabase, no hosted project)

- `supabase start` — local stack started.
- `supabase db reset --no-seed` — applied all migrations through
  `20261129_german_retention_natural_key.sql`; finished cleanly.
- `supabase db query` — verified constraint `uq_learning_retention_natural_key` exists on
  `public.learning_retention_profiles`.
- Applied the migration's `DO` block twice via `supabase db query`; second application was a
  no-op — idempotency PASS.
- `bash scripts/security/run_rls_matrix_local.sh` — `rows=247 pass=247 fail=0 blocked=0`.
- `RLS_PROOF_UNHARDENED=1 bash scripts/security/run_rls_matrix_local.sh` — negative control
  reproduced the defect (`fail=177`) and exited 1 as required.

## Gate results (fresh local runs)

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS — 0 errors |
| `npm run lint` | PASS — 0 errors (131 pre-existing warnings) |
| `npm test` | PASS — 123 files / 659 tests |
| `node scripts/architecture/validate_boundaries.js` | PASS — 0 violations |
| `npm run lint:cycles` | PASS — 0 errors (13 existing orphan warnings) |
| `npm run check:i18n` | PASS — 85 files, 0 violations |
| `npm run check:no-raw-hex` | PASS — 326 files, token-only |
| `node scripts/qa/qa_runner.js` | PASS — all systems verified |
| `npm run build` | PASS — Expo web export |
| `npm run perf:budget` | PASS — 446,877 B gzip / 450,000 B; 41 chunks |
| `npm run perf:login-route` | PASS — 674,662 B / 733,000 B |

## Not claimed

- No CI URL, hosted-AI call, device walk, APK, tag or release.
- No claim that queued writes have reached a hosted backend; they remain explicitly queued until
  `flushGermanReviewQueue` succeeds against an authenticated owner.
