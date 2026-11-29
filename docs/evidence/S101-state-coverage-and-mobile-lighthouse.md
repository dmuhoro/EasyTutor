# Sprint 101 W2 — C37 state coverage and GT-24/D12 mobile Lighthouse

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_101_pilot_to_90.md`
**Branch base:** `main` `d741fc6` (after PR #102)

## C37 — empty / error states on every screen

`tests/design/states.test.ts` maps all nine state-bearing entries in
`docs/design/stitch/coverage.json` to exact handler strings in **shipped,
non-archived product files**. It also rejects an injected unknown state slug and
refuses ledger-target drift. This is a source-level coverage gate, not a claim
of visual parity; the real-route behaviour proof for the tutor's offline,
not-in-notes and daily-limit states remains
`tests/screens/phase2-tutor-session.test.tsx`.

### Red / green control (observed)

| Control | Command | Observed result |
|---|---|---|
| GREEN | `npm test -- tests/design/states.test.ts` | `Test Files 1 passed (1)`, `Tests 4 passed (4)` |
| RED — handler removed | temporarily changed `t('notInNotesYet')` to `t('notInNotesYet_DISABLED')` in `screens/tutor/session.tsx`, then restored | `AssertionError: state-not-in-your-notes: missing "t('notInNotesYet')" in screens/tutor/session.tsx`, `Tests 1 failed / 3 passed` |

The first draft of this gate used a loose `includes('notInNotesYet')` matcher and
**failed to go red** when the handler was renamed. That was rejected as a false
gate: every token was replaced with an exact source string (including the `t()`
call and the JSX condition) and the red control was repeated until it fired.
No threshold was loosened to obtain the green result.

## GT-24 / D12 / E15-T2 / E15-T3 — mobile Lighthouse preset

- `docs/performance/lighthouse-floors.json` pins version 1 floors: desktop 80
  (source `docs/evidence/2026-11-23-lighthouse-80.md`), mobile 60 with
  `requiresMedianOf3: true` (source `docs/evidence/daniel-D12.md` and DEC-03).
  The floor is **not lowered**; the script fails closed when the config, its
  provenance file, or the median rule is missing.
- `scripts/perf/lighthouse_math.mjs` holds pure `medianOfThree` and
  `resolveFloor` helpers, with `.d.mts` typings. `tests/perf/lighthouseMath.test.ts`
  exercises labelled fixture controls: green `[60,61,62] → 61 ≥ 60`, red
  `[58,59,60] → 59 < 60`, and rejection of short runs, NaN, out-of-range scores,
  bad preset, malformed JSON, wrong schema and mobile without median provenance
  (`Test Files 1 passed (1)`, `Tests 7 passed (7)`).
- `scripts/perf/lighthouse_desktop.mjs` now accepts `--preset=mobile` with an
  exactly-three-run median and `--form-factor=mobile`; desktop keeps its single
  run and `--preset=desktop`. Unknown arguments, a mobile run count other than
  three, and a desktop run count other than one are rejected:
  `FAIL: unknown preset: tablet`, `FAIL: mobile gate requires exactly 3 runs`,
  `FAIL: unknown argument: --typo`.
- The gate remains **out of blocking CI** (no workflow step invokes
  `perf:lighthouse`); no floor or matcher was weakened to make it green.

### Real measured run (expected RED — recorded, not hidden)

`npm run perf:lighthouse -- --preset=mobile` on the local web export:

```
/       performance=45/100 (runs=45,43,48)  FAIL (min 60)
/login  performance=45/100 (runs=45,46,42)  FAIL (min 60)
LIGHTHOUSE GATE FAILED — /=45, /login=45 below 60/100.
EXIT=1
```

For comparison, the unchanged desktop preset on the same export measured
`/` 72 and `/login` 78 against its 80 floor (`EXIT=1`). Both are honest local
measurements, not production/Vercel numbers.

`GT-24`, `E15-T2` and `E15-T3` are **not promoted**. A green control using
labelled fixture numbers proves the gate logic; it does not prove the app meets
the floor. A real pass requires performance work and a green run on the exact
build — not a lower floor.

## Not claimed

No visual or pixel parity, no hosted measurement, no device walk, no APK
rebuild and no readiness promotion. Exact ratchet moved from 122 files / 649
tests to 124 files / 660 tests in the same change.
