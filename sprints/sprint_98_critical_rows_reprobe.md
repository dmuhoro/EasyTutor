# Sprint 98 — critical-row re-probe and honest layer assessment

**Date:** 2026-11-29 · **Base:** `main` `af02578` · **Type:** owner-row probe,
no register promotion.

## Trigger

Owner asked to clear the five remaining PILOT critical rows (`C45`, `D02`,
`D03`, `D05`, `D10`) and execute the highest-value unblocks: staging access,
Google OAuth callback console, signed APK plus live test user, and missing
acceptance scripts/tests. Authority to execute Daniel-only rows was granted
again.

## Premise check (read-only, name/lookup only)

| Probe | Observed | Consequence |
|---|---|---|
| `supabase orgs list --output json` | HTTP 403 `Missing required permission(s): organizations_read` | Cannot create/select a staging Supabase project. `D03` and `C45` blocked. |
| `supabase projects list --output json` | only `easytutor`, `ACTIVE_HEALTHY`, linked | No staging project exists. |
| `gcloud` | not installed | No authenticated Google Cloud console path for the OAuth callback. `D10` blocked. |
| `eas whoami` | exit 0 (authenticated) | An EAS preview build is agent-feasible; device proof still needs a device. |
| EasyTutor APK search | no `.apk`/`.aab` in this repo | `D06` device proof blocked until a build is installed. |
| `supabase config push` | previously showed 19 unrelated setting changes | No targeted auth-config write is available; blanket push refused. |

No secret value, credential, token or learner datum was printed or written.
Only command exit codes, permission names, project names and statuses were used.

## Missing acceptance targets (implementation layer assessment)

- `src/domain/learning/socratic.ts` exists, but no shipped screen imports it;
  adding `tests/flows/tutorSession.test.ts` against that helper would test an
  orphan, not the real tutor path. `C13` stays PARTIAL until it is wired.
- No diagram primitive exists in `components/`, `screens/` or `src/`; `C16`
  and `GT-22` need a feature, not a test file.
- `docs/design/stitch/manifest.json` exists, so a coverage test could be
  written, but `C35` is not on the PILOT critical path.
- `scripts/ops/capacity_model.mjs` does not exist. The recorded D07 facts show
  200,000 tokens/day at 1,000 tokens/call = 200 calls/day organisation-wide,
  which is **20 calls/learner/day at 10 learners** — far below the ratified
  200/learner/day assumption. A model that exits 0 while claiming the current
  free tier supports the pilot would be dishonest; `GT-18`/`E16-T1` need a
  provider-tier decision (`D16`) first.
- `npm run perf:lighthouse -- --preset=mobile` ignores `--preset` (desktop
  script only) and the approved mobile floor (60, then 80) has no measured
  baseline. `E15-T2`/`E15-T3` cannot be green yet.

## Decision

No critical row is promoted. No evidence file with a `daniel-D##` acceptance
name is fabricated. The remaining blockers require owner-side access, billing
permission, artefacts or facts that authority alone does not create. Record the
probe, keep the register honest, and request the specific unblocks.
