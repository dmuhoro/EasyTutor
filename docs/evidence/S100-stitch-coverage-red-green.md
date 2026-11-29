# Sprint 100 — honest Stitch coverage ledger: red/green evidence

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_100_stitch_ui_and_staging_smoke.md`

## Why this gate exists

`STATUS.md` explicitly rejected a manifest-parity test as a false gate: the 35
downloaded screens are design references, not runtime code, and most are only
partially realised. The replacement is a **coverage ledger**, not a parity
claim: `docs/design/stitch/coverage.json` assigns each manifest slug one of
`WIRED-LIVE`, `WIRED-PARTIAL`, `UNWIRED` or `DEAD`, names a product target only
when the status claims a live counterpart, and records an honest note. The old
coverage table in `docs/design/stitch/README.md` was stale (it called the live
tutor route dead and mapped Library to an unrelated route); it now points at
the ledger.

Current ledger: 35 slugs, 17 `WIRED-LIVE`, 18 `WIRED-PARTIAL`, 0 `UNWIRED`,
0 `DEAD`. No visual-parity, device or readiness claim follows from these
numbers.

## What the test enforces

`tests/design/stitchCoverage.test.ts` fails closed when:

1. a manifest slug is missing from the ledger or an unknown slug is added;
2. a status outside the declared enum, or an empty note, appears;
3. a `WIRED-LIVE` / `WIRED-PARTIAL` entry names no target, a missing file or a
   path outside the product tree;
4. any target points into `archive/`, `tests/` or `docs/design/stitch/`;
5. an `UNWIRED` / `DEAD` entry claims a live target.

The manifest itself is asserted to hold exactly 35 screens, so a silent shrink
of the reference set also fails.

## Observed controls

All red controls were temporary local mutations of `coverage.json`, restored
immediately afterwards. No test, threshold or matcher was weakened.

| Control | Observed result |
|---|---|
| Remove the `home` entry | `expected …length of 35 but got 34` — 1 failed / 4 passed |
| Point `home` at `app/does-not-exist.tsx` | `home target missing` — 1 failed / 4 passed |
| Point `home` at `archive/home.tsx` | `home points into archive` — 2 failed / 3 passed |
| Change `home` status to `WIRED-PERFECT` | undeclared status — 1 failed / 4 passed |
| Mark `home` `UNWIRED` but keep a live target | `home must not claim a live target` — 1 failed / 4 passed |

GREEN after restore:

```
$ npm test -- tests/design/stitchCoverage.test.ts
Test Files  1 passed (1) | Tests  5 passed (5)
```

The exact test ratchet moved from `120 files / 641 tests` to
`121 files / 646 tests` in `AGENTS.md` and `.github/workflows/ci.yml` in the
same change. No readiness row is promoted: `C35` still requires its full
acceptance evidence, and this ledger only proves honest mapping and target
existence.

## Not claimed

- No screen was pixel-compared with a Stitch screenshot.
- No new screen was implemented by this change; implementation is recorded in
  the S100 check-email evidence.
- No APK rebuild, tag, release or hosted verification follows from this gate.
