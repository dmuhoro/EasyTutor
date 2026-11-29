# Sprint 101 W1 — C13 Socratic wiring and C16/GT-22 diagram scope truth

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_101_pilot_to_90.md`
**Branch base:** `main` `e7e24b1` (green CI `46272762857`)

## C13 — Socratic tutoring strategy (wired at the real boundary)

### Real boundary before the change

- `screens/tutor/session.tsx` called `buildSystemPrompt({ ..., isSocratic: false, ... })`
  on a fixed literal: the learner had no way to select the strategy on the
  tutor-session surface.
- `screens/tabs/study.tsx` already wired `isSocratic: mode === 'Teach & Quiz'`
  into `buildSystemPrompt` and then called `askTutor(sysPrompt, ...)`; that
  path was preserved, not altered.
- `services/systemPrompts.ts` already emitted the `SOCRATIC TEACHING METHOD`
  directive only when `isSocratic` is true. No prompt text was weakened.

### Change

- Added a learner-controlled `socraticMode` boolean to `screens/tutor/session.tsx`,
  defaulting to **false** (fail closed), exposed through a labelled toggle using
  the existing locale key `bc` ("Socratic Guidance"). No new user-visible literal
  and no raw hex were introduced.
- The same state now feeds `isSocratic` in the real `buildSystemPrompt` call whose
  output is passed to `askTutor` on that screen. Provider selection remains with
  `resolveProviderSelection` / `selectProvider` inside `lib/api.ts`; this change
  does not bypass the rail.

### Red / green control (observed, not inferred)

| Control | Command | Observed result |
|---|---|---|
| RED — before the fix | `npm test -- tests/flows/tutorSession.test.ts` | 1 failed / 2 passed; assertion `expected source not to match /isSocratic:\s*false/` on `screens/tutor/session.tsx` |
| GREEN — after the fix | `npm test -- tests/flows/tutorSession.test.ts` | `Test Files 1 passed (1)`, `Tests 3 passed (3)` |
| Boundary proof | `npm run typecheck` | exit 0 |
| Locale proof | `npm run check:i18n` | `PASS — 85 shipped screen files scanned; 0 user-visible literals outside t()` |

The gating test asserts three things on shipped files: the study screen selects
the strategy for `Teach & Quiz` and sends the built prompt through `askTutor`;
the tutor screen no longer hard-disables the strategy and does drive it from the
new state; and the prompt builder emits the directive only when selected. This
is a **wiring** proof. It does not claim better pedagogy, a live AI call, a
device walk, or visual parity.

## C16 / GT-22 — diagram renderer: NOT IN SCOPE (no fabricated primitive)

```
grep -rln -i 'diagram' components screens src lib
(exit 0, no matching shipped source files)
```

`C16` and `GT-22` stay `MISSING` in `docs/readiness/register.json`. No diagram
component was invented to make a gate pass, and no evidence was written claiming
a renderer exists. The only Stitch diagram references are design files under
`docs/design/stitch/`, which are references, not shipped code. Promoting these
rows requires a product-scope decision from the owner, not a test tweak.

## Not claimed

No readiness row was promoted by this change. No APK rebuild, tag, release,
hosted run or device proof is included here. The exact test ratchet moved from
121 files / 646 tests to 122 files / 649 tests in the same change.
