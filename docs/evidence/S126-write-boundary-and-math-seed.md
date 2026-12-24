# Sprint 126 Evidence — Real quiz/progress write boundary + canonical hs-math seed

**Date:** 2026-12-22 (updated 2026-12-24) · **Mode:** local gates + owner-applied production migration; no credentials read, guessed, or pasted.

## Red → green controls

| Control | Command | Red | Green |
|---|---|---|---|
| Quiz/progress write boundary | `npx vitest run -c vitest.config.js tests/flows/quizProgressWriteBoundary.test.ts` | `7 failed / 1 passed` (`S126-write-boundary-red.txt`) | `8/8` in `30/30` targeted (`S126-write-boundary-green.txt`) |
| Canonical `hs-math` seed lockstep | `npx vitest run -c vitest.config.js tests/knowledge/hsMathCurriculum.test.ts` | `2 failed / 2 passed` (`S126-hs-math-seed-red.txt`) | `4/4` (`S126-hs-math-seed-green.txt`) |

Negative controls observed green before the fix: `resolveTopicIdOrThrow` refuses
an unresolvable topic with `[DB WRITE FAILURE]`. No test was weakened; the
existing B8 read-failure control was strengthened to require explicit rejection.

## Full local gates (this tree)

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS (0 errors) |
| `npm run lint` | PASS (0 errors; 154 pre-existing warnings on this branch) |
| `npm test` | PASS (178 files / 961 tests on final CI-fix tree; 177 files / 957 tests on `ab93857`) |
| `node scripts/architecture/validate_boundaries.js` | PASS (0 violations) |
| `npm run check:i18n` | PASS (86 screen files, 0 literals) |
| `npm run check:no-raw-hex` | PASS (369 shipped files) |
| `npm run guard:secrets` | PASS (674 files + public env allowlist) |
| `npm run check:ai-boundary` | PASS |
| `npm run readiness:check` | PASS (153 rows; PILOT 77.6%, `READY=NO`) |
| `npm run build` + `node scripts/perf/check-entry-budget.js` | PASS (gzip 444,839 / 450,000 B; raw 1,691,855 / 1,750,000 B; 45 route chunks) |
| `npm run e2e:full` | PASS (13/13 real-stack tests, incl. automotive quiz + persisted `quiz_sessions`/`user_progress`) |

## PR #123 CI-fix red → green (2026-12-24)

| Control | Red | Green |
|---|---|---|
| PostgREST-faithful multi-row `executeGovernedWrite` (`tests/infrastructure/governedWrites.multiRow.test.ts`) | `2 failed / 2 passed` (406 PGRST116 on array insert/upsert) | `16/16` with boundary + seed suites (`docs/evidence/S126-ci-fix-red.txt`) |
| Local real-stack e2e (`npm run e2e:full`) | `[SUPABASE ERROR] {table: quiz_sessions, action: insert_or_rpc, status: 406, message: Cannot coerce the result to a single JSON object}` at `Question 1 of 15`; then `Was this helpful?` dialog intercepting `Next Question` at Question 11 of 15 | **13 passed (1.5m)** |
| Web entry budget (`npm run build && node scripts/perf/check-entry-budget.js`) | `gzip 453429 B > 450000 B` in CI (`452125 B` local) | `gzip 444839 B`, `raw 1691855 B`, `45 route chunks` — PASS (budget unchanged) |

## Hosted truth (owner gates 1–4 PASS)

- `main` branch protection: **PASS** in both `dmuhoro/EasyTutor` and
  `dmuhoro/Software-Factory` (`strict: true`, `enforce_admins: true`,
  `allow_force_pushes: false`, non-empty required contexts, 1 approving review,
  `dismiss_stale_reviews: true`).
- `supabase migration up --remote --yes`: **PASS** —
  `Applying migration 20261222_hs_math_curriculum_seed.sql... Remote database is up to date.`
- Read-only production verification (`iypolnvuwgdxzxviyxqr`):
  `subjects(id='hs-math') = 1`; `topics(subject_id='hs-math') = 6`, all six
  UUIDs byte-matching `canonicalTopicId()`, `sort_order` 1–6,
  `form_level = 'KCSE Syllabus'` (Algebra `525293cf-c922-44a5-8b70-676a1c748865`,
  Geometry `efcd8224-9af6-485d-853b-7a797ac48b71`,
  Trigonometry `64bb289b-fa99-4c19-8e22-74825f4584b4`,
  Statistics `16c4a3a5-73d9-486d-851d-abc8899eab03`,
  Numbers `f0671145-d16b-4c19-810c-8d5cc2c2bd5e`,
  Calculus `63fdf56f-1dd3-458e-8e2e-20e170d1dbed`). Three DRAFT
  `UNI-AUTO-ENGINEERING-MATHEMATICS` topics remain intact.
- `GROQ_API_KEY` rotated server-side as a Supabase Edge secret
  (`supabase secrets set --yes`); name/lookup proven, value never shown.
- `npm run smoke:live`: **FAIL** — `fetch failed` for
  `https://easytutor-ten.vercel.app/`, `/login`, `/manifest.json` (10.5 s each);
  TCP 443 to Vercel edge IPs times out on both hosts including `vercel curl`.
- **Still owner-blocked:** PR #123 CI + merge, Gate 5 non-Daniel production test
  learner, Gate 6 hosted reachability, hosted B10 learner journey, `D05` live
  hosted AI. No hosted learner or seed-write claim.
