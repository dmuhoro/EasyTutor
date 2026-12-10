# CI 48058637995 — boot-sync banner intercepted the automotive quiz control (fixed in v1.20.4)

**Date:** 2026-12-08
**Scope:** test tooling only — no product code, guard, schema, or secret changed.
**Version:** v1.20.3 tag `2342a42` still failed one real-stack e2e test; v1.20.4
fixes the deterministic banner recovery and adds a red-before-green control.

## What CI observed

Run `48058637995` on `2342a42` (`v1.20.3`):

- build — **success**
- RLS matrix (251 assertions) — **success**
- real stack — **failure**: `tests/e2e/automotiveFlow.demo.spec.ts`,
  `quiz completes and persists against the canonical topic`, test timeout of
  120 s exceeded.

The onboarding fixture from v1.20.3 was green; this was a different transient.

## Root cause (source- and log-cited)

The call log from the failed run:

```
- locator resolved to <div ...>Exams (Quiz)</div>
- attempting click action
  - element is visible, enabled and stable
  - scrolling into view if needed
  - <section role="region" ... aria-label="Session or profile sync timed out.
    Using offline defaults.">…</section> intercepts pointer events
- retrying click action
```

On a slow runner the app's bounded boot deadline fires before profile sync
settles and paints a `z-50` overlay:

- `app/_layout.tsx:86-95` — the bounded boot deadline sets the profile error.
- `app/_layout.tsx:356-370` — the banner renders `absolute top-0 left-0 right-0
  z-50`, covering the roadmap header where the "Exams (Quiz)" control lives
  (`screens/university/[course]/roadmap.tsx:133-145`).

The banner is a real, user-reaching state with a real recovery path: its Retry
button calls `syncProfile()` (`app/_layout.tsx:362-367`), and a successful sync
clears the error (`app/_layout.tsx:176`, `setProfileError(null)`).

A Playwright `click()` cannot use that recovery, so it retried until the test's
120 s timeout. The product path was not broken; the test could not reach it.

## Fix (test tooling, no weakened assertion)

`tests/e2e/automotiveFlow.demo.spec.ts`:

- `:138` — `clearTransientSyncBanner(page)`: if the `role="region"` banner with
  a "Using offline defaults." label is present, click the banner's own **Retry**
  text and wait (bounded 20 s) for the region to hide. It never force-clicks
  through the overlay, so a genuinely stuck banner still fails.
- `:301` — called after the onboarding-fixture reload.
- `:326` — called before the quiz entry click.
- `:413` — new control test: force a real `500` on `${SUPABASE_HTTPS}/rest/v1/profiles*`,
  reload, assert the banner is visible, unroute, then recover via
  `clearTransientSyncBanner`.

## Red-before-green (observed)

The new control was observed **RED** before the recovery step existed: with the
Retry click removed, the run failed with

```
20 × locator resolved to <section role="region"
  aria-label="Profile sync failed. Using offline defaults." ...>
  - unexpected value "visible"
```

i.e. the banner really is present and really does not clear without the Retry
path. Restoring the Retry click makes the same control green.

## Verification

Local real stack (Docker Supabase, Kong `127.0.0.1:54331`), built `dist/`:

```
Running 10 tests using 1 worker
  ✓ 5 automotiveFlow.demo.spec.ts
  ✓ 5 coreLoop.demo.spec.ts
  10 passed (24.7s)
```

## Honest classification

- **Proven:** the interception (CI call log), the banner's source path, the
  Retry recovery, and the red-before-green control above; the full local suite
  is 10/10.
- **Known UX observation (not fixed here):** the banner is a `z-50` full-width
  overlay with `pt-14`; in the degraded/offline state it also covers the header
  controls until the user taps Retry. This is pre-existing product behaviour,
  not introduced by this patch. It is left unchanged in a test-only release and
  recorded for a future UI/UX pass.
- **Not claimed:** a hosted/production e2e run. The v1.20.4 tag's CI run is the
  remote gate, bound in `STATUS.md` when complete.
- No product behaviour, database, migration, or secret was changed.
