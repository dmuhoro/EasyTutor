# Sprint 97 — migration proof red/green and false-gate repair

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_97_ci_provable_rows.md`
**Row:** `C46` — migrations apply from zero

## False gate found

`scripts/security/proof_migration_chain.sh` was the registered acceptance
command. With a deliberately invalid temporary migration it printed:

```
FAIL zz_s97_red_proof.sql
FAILED_COUNT=1
exit=0
```

It reported failure and still returned success. On the clean checkout it also
reported `FAILED_COUNT=1` (11 migration failures) because the raw Postgres image
does not reproduce the full Supabase extension setup. It cannot prove `C46`.

## Diagnostic repaired

The script now ends with `exit "$FAILED"` and is documented as a local
diagnostic, not the acceptance gate. No SQL, migration, image, port or assertion
was changed.

## Real gate under test

The gate CI actually runs is `.github/workflows/ci.yml:87`:
`supabase db reset --no-seed`. It replays every committed migration from zero
against the local Supabase stack.

### Red — broken migration

A correctly named, untracked migration `20991231_s97_red.sql` containing
`THIS IS NOT VALID SQL;` was added, reset was run, and the file was removed and
the stack restored:

```
Applying migration 20991231_s97_red.sql...
{"_tag":"Error","error":{"code":"MigrationApplyError",
 "message":"ERROR: syntax error at or near \"THIS\" (SQLSTATE 42601)"}}
exit=1
```

### Green — committed tree

After removing the invalid migration and restoring the stack:

```
Finished supabase db reset on branch main.
exit=0
```

## CI proof

- PR head `60cc5fd`: CI `46238486580` fully green on `build`, `RLS matrix` and
  `Real stack`. The `Real stack` job ran `supabase db reset --no-seed` and
  `npm run test:e2e:a11y` successfully.
- Merge on `main` `95be46e`: CI `46238807176` fully green on the same three
  jobs.
- `C46` and `E15-T1` were promoted only on those green run URLs. `E2-T4` was
  not promoted: its Playwright trace upload uses `if: failure()` and was
  skipped on green runs, so a green run does not exercise it.

## What this proves

`supabase db reset --no-seed` rejects a broken migration and accepts the
committed chain. This is the command already executed on every green CI run,
so it can serve as `C46`'s CI evidence. The old diagnostic is no longer the
acceptance command; promoting `C46` on it would have claimed a protection it did
not provide.

CI proof on the exact PR-head and `main` SHAs is recorded in `STATUS.md` and
`docs/READINESS.md` after those runs are green. The local controls above alone
do not promote any row.
