# Sprint 100 — Stitch `check-your-email` screen: red/green evidence

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_100_stitch_ui_and_staging_smoke.md`

## Real path before the change

`app/(auth)/login.tsx:65-76` requested a Supabase confirmation email and then
showed only a success toast, leaving the learner on a form that could look
signed in while unconfirmed. The Stitch export
`docs/design/stitch/check-your-email/code.html` had no screen counterpart:
the README coverage map already recorded this as a gap.

## Change

- Added `app/(auth)/check-email.tsx` (lazy route wrapper) and
  `screens/auth/check-email.tsx`, built from shipped primitives and
  `src/design/tokens.ts` classes only — no raw hex, no new dependency.
- Registered the route in `app/(auth)/_layout.tsx`.
- On successful sign-up, `app/(auth)/login.tsx` now calls
  `router.replace('/(auth)/check-email')`. The toast remains; the new screen
  states only that a confirmation email was requested, never that the address
  is verified.
- Route smoke count moved deliberately from 42 to 43 and the named critical
  route list gained `app/(auth)/check-email.tsx`. The route-mount loop covers
  the new screen automatically.
- Added a source-level wiring assertion in `tests/smoke/routes.smoke.test.tsx`
  so the sign-up branch cannot silently lose the navigation. The exact test
  ratchet moved from `119 files / 632 tests` to `120 files / 641 tests` in
  `AGENTS.md` and `.github/workflows/ci.yml` in the same change (the router
  adds one auto-generated mount test per route plus the wiring test).

## Observed controls

RED 1 — route count before the file existed:

```
$ npm test -- tests/smoke/routes.smoke.test.tsx
AssertionError: expected 42 to be 43
Test Files  1 failed (1) | Tests  1 failed | 43 passed (44)
```

RED 2 — sign-up wiring removed (temporary local control, restored immediately):

```
$ npm test -- tests/smoke/routes.smoke.test.tsx
FAIL ... wires the real sign-up path to the check-your-email screen
AssertionError: expected 'import { t } ...' to contain 'router.replace(\'/(auth)/check-email\')'
Test Files  1 failed (1) | Tests  1 failed | 45 passed (46)
```

GREEN — both files present and wiring restored:

```
$ npm test -- tests/smoke/routes.smoke.test.tsx
Test Files  1 passed (1) | Tests  46 passed (46)
$ npm test
Test Files  120 passed (120) | Tests  641 passed (641)
```

Supporting gates: `npm run typecheck` exit 0, `npm run lint` 0 errors,
`npm run check:i18n` PASS (85 shipped screens, 0 literals), `check:no-raw-hex`
PASS (322 files), boundary validator 0 violations.

## Budget regression and fix (no budget was raised)

The first PR-head CI run `46265343534` failed the unchanged 450,000 B gzip entry
budget: baseline `main` run `46263550620` was 449,985 B; the PR head was
450,349 B (349 B over). Controlled local builds isolated the cause: the
`Stack.Screen` registration adds 7 B, the sign-up navigation adds 31 B, and the
new route file adds the rest to the generated route manifest. Raising
`perf-budget.json` was refused.

Fix: `app/(auth)/login.tsx` is now a lazy route wrapper and the 314-line login
screen lives in `screens/auth/login.tsx`, matching the existing
`update-password` route pattern. The sign-up wiring is unchanged and the
source-level assertion now reads the lazy screen file. Local measurement after
the move: gzip 446,877 B / raw 1,692,694 B (both below the unchanged budgets),
41 route chunks (minimum 30), login route 674,326 B / 733,000 B, 9/9 e2e smoke
pass. Red control after the move: deleting the wiring line from the lazy screen
made the assertion fail; restoring it made it pass.

## Not claimed

- No visual/pixel parity with the Stitch screenshot is claimed; only the named
  screen and its real sign-up wiring are implemented.
- No email was sent and no confirmation was observed in this session.
- No readiness row was promoted by this change; no APK rebuild yet.
