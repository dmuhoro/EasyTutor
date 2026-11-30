# Sprint 101 — release preparation 1.18.0 (pre-tag record)

> Superseded by `docs/evidence/S101-v1.18.0-release-closeout.md`. This file records the
> state before the owner's exact `TAG v1.18.0` instruction; it is not a current release claim.

**Date:** 2026-11-29 · **Spec:** `sprints/sprint_101_pilot_to_90.md` ·
**Base:** merged `main` `485bd79` after PR #105.

## What changed and why

- `package.json`, `package-lock.json`, `app.json`: `1.17.0` → `1.18.0`.
- `v1.17.0` is the owner-tagged baseline (tag object `96815a1f…`, peeled commit
  `3940b4e…`, branch `feat/daily-german-learning`). That line is now merged into
  `main`, which additionally carries the opt-in Socratic tutor mode (C13) and the
  S101 W2/W3 gates. The source version advances to reflect that merged behaviour.

## What is explicitly NOT claimed

- No `v1.18.0` tag and no GitHub release were created. The owner's exact command
  is required before either is attempted.
- No APK was rebuilt for this version; the published preview APK predates C13.
- No readiness row was promoted and no CI run URL is asserted for a tag.
- No device, hosted AI, staging or live sign-in proof is claimed here.

## Verification

The full local gate is run on this branch before the PR: typecheck 0, lint 0
errors, 129 files / 690 tests, i18n, no raw hex, boundaries, governance, imports,
AI boundary, QA, web export and both size budgets.
