# Sprint 126 Evidence — Real quiz/progress write boundary + canonical hs-math seed

**Date:** 2026-12-22 · **Mode:** local, credential-free, no remote writes, no secrets read.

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
| `npm test` | PASS (177 files / 957 tests on this branch; 176 files / 960 tests in the local working tree with separate uncommitted Sprint 125 desktop work) |
| `node scripts/architecture/validate_boundaries.js` | PASS (0 violations) |
| `npm run check:i18n` | PASS (86 screen files, 0 literals) |
| `npm run check:no-raw-hex` | PASS (368 shipped files on this branch) |
| `npm run guard:secrets` | PASS (677 files + public env allowlist) |
| `npm run check:ai-boundary` | PASS |
| `npm run readiness:check` | PASS (153 rows; PILOT 77.6%, `READY=NO`) |

## Hosted truth

- `npm run smoke:live`: **FAIL** — `fetch failed` for
  `https://easytutor-ten.vercel.app/`, `/login`, `/manifest.json` (10.5 s each).
- `supabase migration list --remote`: **BLOCKED** —
  `DbConfigLoginRoleStatusError` / `28P01: password authentication failed for user "supabase_admin"`
  on linked production project `iypolnvuwgdxzxviyxqr`. Migration file is
  authored but **not applied**; owner action is credential rotation + `supabase migration up --remote`.
- No production seed, no production test user, no hosted learner journey claim.
