# Sprint 101 L6 — docs, version bump and release handover

**Date:** 2026-11-29 · **Commit scope:** one concern — release documentation and version.
**Branch:** `feat/daily-german-learning`, base `82417bf`.

## Product documentation moved with the code

- `README.md`: the German track now describes the lazy drill, governed review queue, labelled
  `de-DE` fallback, tutor prefill and opt-in explanation with fail-closed source labels. The
  Quality Gates section lists 125 files / 672 tests, 5 e2e walkthrough cases and named commands
  that demonstrate the wired German path. Reminders remain documented as blocked.
- `CHANGELOG.md`: one `[1.17.0]` release entry covering L0–L5, plus per-layer entries with their
  red/green controls and gate results.
- `STATUS.md`: version 1.17.0, current local gate numbers, per-layer L4/L5 rows and an explicit
  note that no CI URL or merged-SHA promotion is claimed for this branch.
- Version bumped consistently in `package.json`, `package-lock.json` and `app.json`.

## Gate inherited from the release commit

| Gate | Result |
|---|---|
| `npm run typecheck` | PASS — 0 errors |
| `npm run lint` | PASS — 0 errors (131 existing warnings) |
| `npm test` | PASS — 125 files / 672 tests |
| `node scripts/architecture/validate_boundaries.js` | PASS — 0 violations |
| `npm run lint:cycles` | PASS — 0 errors (13 existing orphan warnings) |
| `npm run check:i18n` | PASS — 87 shipped screen files |
| `npm run check:no-raw-hex` | PASS — 329 shipped source files |
| `node scripts/qa/qa_runner.js` | PASS — all systems verified |
| `npm run build` | PASS — Expo web export |
| `npm run perf:budget` | PASS — 447,244 B gzip / 450,000 B |
| `npm run perf:login-route` | PASS — 676,800 B / 733,000 B |
| `npm run e2e:full` | PASS — 5/5 real local Supabase harness |

Docs-only changes in this layer do not alter product behaviour; the inherited gate above is
re-run locally before tagging.

## Release verification (observed after tagging)

- Pushed branch ref: `refs/heads/feat/daily-german-learning` →
  `3940b4e1fc494d7d98b9bc9da0d81d923c15bb72`.
- Pushed annotated tag ref: `refs/tags/v1.17.0` →
  `96815a1f81825527392f2a912ef42e0afe78074d` (type `tag`), peeled commit
  `3940b4e1fc494d7d98b9bc9da0d81d923c15bb72`, matching the branch ref exactly.
- GitHub release: `https://github.com/dmuhoro/EasyTutor/releases/tag/v1.17.0` —
  `tag_name=v1.17.0`, `draft=false`, `prerelease=false`. The API's `target_commitish`
  field defaults to `main`; the release is attached to the pushed `v1.17.0` tag object above,
  not to a new tag on `main`.
- CI did not trigger on this branch push: `.github/workflows/ci.yml` runs pushes only for
  `main`/`master` and pull requests targeting them. No PR was opened in this scope, so no CI
  URL or merged-SHA promotion is claimed.

## SAFE NOW / BLOCKED / NOT CLAIMED

- **SAFE NOW:** the documented commands reproduce the wired German path locally.
- **BLOCKED:** hosted-model live call (owner/setup), device reminders (device + owner), CI URL
  and merged-SHA promotion for this branch.
- **NOT CLAIMED:** B1/B2 fluency, exam or visa outcomes, offline German voice, APK/device walk,
  official content provenance, or any secret/token in a commit or evidence file.
