# CI 48057326809 — automotive e2e onboarding-fixture race (fixed in v1.20.3)

**Date:** 2026-12-08
**Scope:** test tooling only — no product code, guard, or schema changed.
**Version:** v1.20.2 tag `e54e7a0` failed one real-stack e2e test; v1.20.3 fixes
the fixture race.

## What CI observed

Run `48057326809` on `e54e7a0` (`v1.20.2`):

- build — **success**
- RLS matrix (251 assertions) — **success**
- real stack — **failure**: `tests/e2e/automotiveFlow.demo.spec.ts:253`,
  `expect(page).not.toHaveURL(/\/onboarding/)` after the profile fixture and
  reload; 6 passed, 2 did not run.

The failure is in onboarding, a path B7 never touched.

## Root cause (source-cited)

The automotive spec reuses the signed-up user and fast-forwards onboarding by
writing `profiles.onboarding_complete = true` with the service role, then
reloading. But the app itself also bootstraps a default profile when the row
does not yet exist:

- `app/_layout.tsx:155-161` — `syncProfile` inserts
  `onboarding_complete: false` when the select finds no row.

On a slow runner the fixture upsert could land **before** that asynchronous
default write; the late `false` then clobbered the fixture, so the reload
correctly redirected to `/onboarding` from the app's point of view. It passed on
faster local runs, which is why v1.20.1 CI was green.

## Fix (test tooling, no weakened assertion)

`tests/e2e/automotiveFlow.demo.spec.ts`:

- `:118` — `restWaitForProfile(id)` polls (bounded 15 s) until the app has
  created the profile row.
- `:267` — the fixture calls it before the `onboarding_complete: true` upsert.
- `:273` — asserts the upserted row really has `onboarding_complete === true`
  before reloading.

The URL assertion is unchanged. The wait removes only the asynchronous write
that could clobber the fixture; it does not relax what the test proves.

## Verification

Local real stack (Docker Supabase, Kong `127.0.0.1:54331`), built `dist/`:

```
Running 9 tests using 1 worker
  ✓ 4 automotiveFlow.demo.spec.ts
  ✓ 5 coreLoop.demo.spec.ts
  9 passed (29.6s)
```

Targeted automotive spec alone: 4 passed (14.7 s).

## Honest classification

- **Proven:** the fixture race and its source path; the fixed suite passes
  locally against the real local stack (9/9 at the time).
- **Rerun evidence:** rerunning the failed job on the *unchanged* `e54e7a0`
  tree (`gh run rerun 48057326809 --failed`) **passed**, which confirms the red
  job was non-deterministic (a race), not a product regression. The v1.20.3
  fixture fix removes the race rather than relying on luck.
- **v1.20.3 CI outcome:** run `48058637995` on `2342a42` was green on build and
  the RLS matrix, and this onboarding fixture itself passed; it failed later on
  a *different* transient — the boot-sync banner intercepting the quiz header
  control. That second issue is fixed and proven in v1.20.4; see
  `docs/evidence/2026-12-08-ci-automotive-boot-banner.md`.
- **Not claimed:** a hosted/production e2e run. The latest tag's CI run is the
  remote gate and is recorded in `STATUS.md` once complete.
- No product behaviour, database, migration, or secret was changed.
