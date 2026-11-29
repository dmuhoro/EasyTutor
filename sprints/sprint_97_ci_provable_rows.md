# Sprint 97 — CI-provable register rows only (no fabricated promotion)

**Date:** 2026-11-29 · **Base:** `main` `3390be9` · **Type:** gate repair + honest
register promotion.

## Premise check (why this is not a blanket 47-row promotion)

The owner asked to clear all 47 non-CI register rows and the six critical rows.
That cannot be done truthfully:

1. `VERIFIED-IN-CI` requires a `run:` URL from a real CI job
   (`scripts/readiness/score.mjs:105`). CI has no hosted Supabase/Vercel/Google
   console credentials, so remote rows (`D02`, `D03`, `D05`, `D10`) cannot be
   observed there by design. `D02` is already honestly `VERIFIED-LOCAL` with a
   hosted read-back; promoting it to CI would be a false claim.
2. Several acceptance commands target files that do not exist in the tree:
   `scripts/ops/capacity_model.mjs` (`GT-18`, `E16-T1`),
   `tests/flows/tutorSession.test.ts` (`C13`),
   `tests/flows/diagramPrimitive.test.ts` (`C16`, `GT-22`),
   `tests/design/stitchCoverage.test.ts` (`C35`),
   `tests/design/states.test.ts` (`C37`), and no mobile Lighthouse preset exists
   (`GT-24`, `E15-T2`, `E15-T3`). Those are implementation gaps, not CI proofs.
3. The F-row acceptance is `npm run readiness:check`, which only validates the
   register. Passing it does not prove F1–F8 capabilities; promoting on that
   basis would be a false gate.
4. `D01` needs provider-side key rotation, `D03` needs a billable staging project
   (and `organizations_read` is still HTTP 403), `D06` needs a signed APK that
   does not exist, and `D11` is deferred by the owner. Authority to act does not
   create the missing access, facts or artefacts.

## Real boundary in scope

- `scripts/security/proof_migration_chain.sh` was the acceptance command for
  `C46`. It printed `FAILED_COUNT=1` but exited **0** on a broken migration, and
  its clean run also reported 11 failures on this checkout (raw Postgres image
  missing parts of the Supabase extension setup). It is a diagnostic, not a
  usable gate. The real boundary is `.github/workflows/ci.yml:87`
  (`supabase db reset --no-seed`), which replays every committed migration from
  zero and is already green in CI.
- `.github/workflows/ci.yml` already runs `npm run test:e2e:a11y` (`E15-T1`) and
  uploads Playwright traces on failure (`E2-T4`) in the `real-stack` job. Those
  capabilities are CI-observable; their register rows are stale.

## Spec

1. Record the red control on the old diagnostic: a deliberately invalid
   migration produced `FAILED_COUNT=1` with exit 0 — a false gate.
2. Fail closed: make the diagnostic exit `FAILED_COUNT`, and mark it explicitly
   as not the C46 gate. No migration, threshold, matcher, port or budget changed.
3. Prove the real gate with red/green controls: a correctly named invalid
   migration (`20991231_s97_red.sql`) makes `supabase db reset --no-seed` exit 1;
   the clean tree exits 0 and restores the stack. This is the command CI runs.
4. Change `C46` acceptance from the false diagnostic to
   `supabase db reset --no-seed`, citing the red/green proof and the green CI
   run. This is a stronger gate, not a weakened matcher.
5. After a green PR-head run and a green `main` run, promote **only** `C46`,
   `E15-T1` and `E2-T4`, each with the green `run:` URL as evidence, and
   regenerate `docs/READINESS.md` with `npm run readiness:score`.
6. Keep every other row at its honest status. Record the blocked set and why.

## Acceptance

- Red control observed before the fix; negative and positive controls green
  after it.
- Green PR head and green `main` on exact SHAs.
- PILOT `openP0` and `criticalNotCI` fall only by the rows actually proven;
  no readiness row is promoted on a tautological gate.
