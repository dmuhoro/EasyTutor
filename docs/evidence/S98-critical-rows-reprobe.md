# Sprint 98 — remaining PILOT critical rows re-probed

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_98_critical_rows_reprobe.md`
**Owner authority:** re-granted for Daniel-only rows; `D11` still deferred.

## Read-only probes (names/lookups only, no secret value)

| Row | Probe | Result | Status |
|---|---|---|---|
| `C45`, `D03` | `supabase orgs list --output json` | HTTP 403 `organizations_read` missing | blocked |
| `C45`, `D03` | `supabase projects list --output json` | only `easytutor`, `ACTIVE_HEALTHY`, linked | blocked |
| `D10` | `command -v gcloud` | absent; no authenticated Google Cloud console path | blocked |
| `D10` | prior `supabase config diff` | 19 unrelated settings would change on blanket push; no targeted write | refused write |
| `D06` | APK search under this repo | no `.apk` or `.aab` | blocked |
| APK build | `eas whoami` | exit 0 (authenticated) | build feasible |
| APK build #1 | `eas build -p android --profile preview --output ...` | `eas_exit=1`: `--output is allowed only for local builds` | failed |
| APK build #2 | cloud preview build without `--output` | client timed out after 1,800 s (SIGTERM) while uploading a 417 MB archive; no local APK | failed |
| EAS build list | `eas build:list --limit 3 --json` | newest finished build is from 2026-09-15, not this tree; no current artefact | stale |

No key, token, credential, billing field, secret fingerprint or learner datum
was printed or written. Project names, permission names, build statuses and exit
codes only. The 417 MB archive was uploaded from this checkout but the client
was killed before EAS accepted the build; no current APK exists. An `.easignore`
would shrink the archive, but that is build optimisation, not proof, and no
device walk was performed.

## Why the five critical rows were not cleared

- **`C45` / `D03`:** staging needs a new Supabase project. `organizations_read`
  is 403 and only the production project exists. Creating a billable project
  without org permission is not possible from this shell.
- **`D02`:** already `VERIFIED-LOCAL` on a hosted CORS read-back. CI has no
  production Supabase credentials, so this project's remote state is not
  CI-observable. It cannot honestly become `VERIFIED-IN-CI` here.
- **`D05`:** needs one live hosted AI call through the real app path with a
  signed-in user. No live test user, service-role credential or device session
  is available; a direct proxy call would not satisfy the app-path requirement.
- **`D10`:** needs the Google OAuth callback in the provider console. `gcloud`
  is absent and no console credentials exist. Supabase redirect URLs also have
  no targeted write interface; a blanket `config push` would change 19 unrelated
  production settings and was refused.
- **`C46`** was cleared in Sprint 97 and is no longer in this set.

## Implementation layer (not promoted)

- `src/domain/learning/socratic.ts` is orphaned — no shipped screen imports it.
  A `tests/flows/tutorSession.test.ts` against that helper would prove nothing
  about the real tutor route, so it was not added as a shortcut for `C13`.
- No diagram primitive exists for `C16`/`GT-22`; the acceptance test target does
  not exist because the feature does not exist.
- `scripts/ops/capacity_model.mjs` does not exist. D07's recorded limits give
  200,000 tokens/day ÷ 1,000 tokens/call = 200 calls/day organisation-wide,
  i.e. 20 calls/learner/day at 10 learners — ten times below the ratified
  200/learner/day assumption. A green capacity script would hide a real shortfall,
  so it is not written to force a pass. `D16` must decide the provider tier.
- Mobile Lighthouse is desktop-only in this tree (`scripts/perf/lighthouse_desktop.mjs`
  ignores `--preset`) and the approved mobile floor has no baseline, so
  `E15-T2`/`E15-T3` stay open.
- `docs/design/stitch/manifest.json` exists, so `C35` is writable later, but it
  is not on the PILOT critical path.

## Governance

- No register row promoted; no `daniel-D##` gate file fabricated.
- No threshold, matcher, timeout, cap or budget changed.
- No test weakened to go green.
- This record preserves the blocked state with its owner instead of presenting
  it as an engineering backlog item the agent can silently close.
