# Sprint 100 — staging smoke gate: red/green evidence

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_100_stitch_ui_and_staging_smoke.md`

## Why this gate exists

`docs/runbooks/staging-setup.md` documents `gh workflow run staging-smoke.yml
--ref main`, but `.github/workflows/` contained only `ci.yml` and
`flake-proof.yml`. The command would have failed. The workflow now exists and
calls `scripts/smoke/cloud.mjs`, which prints **only** status codes, timings and
config-name counts — never bodies, tokens, keys or credential values.

## Real boundary

The script reads five names from the environment and validates that
`STAGING_URL` and `STAGING_SUPABASE_URL` are HTTPS. It checks:

1. `GET /rest/v1/profiles?select=id&limit=1` with the anon key — schema/migration
   reachability (404 = migrations missing, 401 = auth misconfigured).
2. `POST /auth/v1/token?grant_type=password` with the Daniel-provisioned test
   user — presence of an access token is asserted; the value is never printed.
3. The same governed read with the learner token — real auth/RLS path.
4. `GET STAGING_URL` — 200 is reported as PUBLIC; 401/403 is reported as
   PROTECTED_OR_REACHABLE and is **not** claimed as public.

No paid AI rail is called, no Supabase token is used by the agent, and no local
CLI link/token is widened. `supabase projects list` still shows only the
production project and `gh secret list --repo dmuhoro/EasyTutor` currently shows
no staging secrets, so a real run must fail closed until Daniel sets them.

## Observed controls (fixture values are labelled fixtures, not credentials)

RED 1 — absent configuration:

```
$ env -u STAGING_URL -u STAGING_SUPABASE_URL -u STAGING_SUPABASE_ANON_KEY \
    -u STAGING_TEST_EMAIL -u STAGING_TEST_PASSWORD \
    node scripts/smoke/cloud.mjs --check-config
[SMOKE] FAIL missing config names: STAGING_URL, STAGING_SUPABASE_URL, STAGING_SUPABASE_ANON_KEY, STAGING_TEST_EMAIL, STAGING_TEST_PASSWORD
exit=1
```

RED 2 — injected schema failure (fixture fetch returns 404):

```
$ node /tmp/opencode/work/S100-smoke-fixture.mjs schema404
[SMOKE] config names present=5
[SMOKE] schema.profiles status=404 ms=0
FIXTURE RESULT: FAIL schema.profiles expected 200, got 404
exit=1
```

GREEN — fixture fetch returns 200 with a labelled fake token:

```
$ node /tmp/opencode/work/S100-smoke-fixture.mjs green
[SMOKE] config names present=5
[SMOKE] schema.profiles status=200 ms=0
[SMOKE] auth.sign_in status=200 ms=0
[SMOKE] auth.rls_read status=200 ms=0
[SMOKE] web.root status=200 ms=0
[SMOKE] web.root PUBLIC
[SMOKE] SMOKE PASS
exit=0
```

## Not claimed

- No real staging run has happened; no `run:` URL exists yet.
- `C45`, `D03`, `D02`, `D05` and `D10` are **not** promoted by this gate.
- No sign-in was performed by the agent, and no live AI call was made.
- The fixture script lives outside the repository; no fixture token or secret
  was added to the tree.
