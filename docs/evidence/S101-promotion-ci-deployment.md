# Sprint 101 — observed CI and production deployment proof

**Date:** 2026-11-29 · **Scope:** promotion proof for the merged German track and the
1.18.0 source-version preparation commit. No new product behaviour is claimed here.

## Observed GitHub CI

| Ref | Exact SHA | Run | Result |
|---|---|---|---|
| Merge of `integrate/german-into-main` into `main` (PR #105) | `485bd79118bab52571e847562fe111676c5ea9ea` | https://github.com/dmuhoro/EasyTutor/actions/runs/46292889285 | `success`; `build`, `RLS matrix (247 assertions, fail closed)`, `Real stack (Supabase CLI + full e2e)` all `success` |
| Merge of `chore/prepare-v1.18.0` into `main` (PR #107) | `71b388fdf84b5d28e416fcc6f65ac08f703ea507` | https://github.com/dmuhoro/EasyTutor/actions/runs/46294311104 | `success`; `build`, `RLS matrix (247 assertions, fail closed)`, `Real stack (Supabase CLI + full e2e)` all `success` |
| Merge of promotion-proof docs (PR #108) into `main` | `1bab683a473abc186893ca2a22c57f9ff135af46` | https://github.com/dmuhoro/EasyTutor/actions/runs/46296287152 | `success`; PR head run `46295947991` was also green on `372ed39` |

PR #105 was merged at 2026-11-29T18:01:55Z. PR #106 from
`feat/daily-german-learning` was closed as a duplicate because its product tree was
already in `main`; the Vercel preview check failure on that closed PR was not a
production-failure claim.

## Observed Vercel production state

| Deployment | Git source | State | Alias evidence |
|---|---|---|---|
| `dpl_5dPmRBZnhTEfAXfuhKqPsH8Niq5y` | `main` @ `485bd79118bab52571e847562fe111676c5ea9ea` | `READY`, `target=production` | `easytutor-ten.vercel.app`, `easytutor-dmuhor01.vercel.app`, `easytutor-git-main-dmuhor01.vercel.app` |
| `dpl_7L3nxSvJTSUv7YRLeUchHw97y3YK` | `main` @ `71b388fdf84b5d28e416fcc6f65ac08f703ea507` | `READY`, `target=production` | `easytutor-ten.vercel.app`, `easytutor-dmuhor01.vercel.app`, `easytutor-git-main-dmuhor01.vercel.app` |
| `dpl_AYXTdqf9gCimoLEgm3VwnaDQsNPp` | `main` @ `1bab683a473abc186893ca2a22c57f9ff135af46` | `READY`, `target=production` | `easytutor-ten.vercel.app`, `easytutor-dmuhor01.vercel.app`, `easytutor-git-main-dmuhor01.vercel.app` |

HTTP probes against `https://easytutor-ten.vercel.app/` and
`https://easytutor-ten.vercel.app/login` both returned `200`.

## Explicitly not claimed

- No browser Lighthouse, device walk, hosted AI live call, native notification,
  offline German voice, APK rebuild or learner-data walkthrough was performed here.
- No readiness row is promoted by this evidence; promotion discipline remains per
  `docs/COMPLETION_TRACKER.md`.
- The published `v1.17.0` tag is not moved. The `1.18.0` source version is observed
  in `main`, but this evidence does not create or assert a `v1.18.0` tag/release.
