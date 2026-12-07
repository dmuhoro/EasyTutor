# 2026-12-06 — Sprint 110 product aliveness (Steps 5–7, code-owned)

Spec: `sprints/sprint_110_product_aliveness.md`. Steps 1–4 remain
environment-blocked (gh token invalid + sandbox denies the VS Code credential
socket; Supabase CLI dumps minified JS instead of running; no Vercel rebuild
yet). Everything below is implemented on the real production paths so the next
deploy carries it.

## Unit 1 — Build stamp (Settings footer)

- `scripts/build-info.mjs` (new): writes generated, gitignored
  `constants/buildInfo.ts` from `package.json` + `VERIFIED_GIT_COMMIT_SHA`
  (fallback `git rev-parse --short HEAD`, then `local`) + build date. Same
  generated-not-committed pattern as `scripts/sync-pdf-worker.mjs`.
- Wired into `prebuild` (covers Vercel and local `npm run build`) and
  `postinstall` (covers fresh clones for typecheck/tests) plus
  `prestart`/`preweb`. New `sync:build-info` script.
- `lib/buildInfo.ts` (new): `getBuildStamp()` data only; rendering goes
  through `t('buildStamp', …)` so the sentence stays localizable.
- `screens/settings/index.tsx`: footer
  `Build 1.19.1 · 7852d95 · 2026-12-06` with `accessibilityLabel`.
- Locales: `buildStamp` added to en/sw/fr (sw/fr marked DRAFT pending Daniel
  review, per Sprint 101 precedent).
- Drive-by truth fix: `app.json` version was `1.19.0` while `package.json` /
  `package-lock.json` are `1.19.1` (the 1.19.1 patch bump missed it).
  Aligned to `1.19.1`.
- Red control: `settings-build-stamp` fails without the footer; green after.
  `tests/lib/buildInfo.test.ts` pins shape + package-version parity.

## Unit 2 — Honest pending-sync count (Home chip)

- Root cause found by test, not assumed: `CanonicalLearnerState` (output)
  had no `pendingSyncCount` — `projectCanonicalLearnerState` derived
  `syncState` from it and dropped it, so the first chip edit rendered
  `Syncing · undefined` (caught by the new test, never shipped).
- Fix at the contract: output gains `pendingSyncCount` (additive, set from the
  existing input — no consumer breaks; `toEqual` pairing tests still hold).
- `hooks/useCanonicalLearnerState.ts` now sums real sources: one for the
  progress sync plus `roadmapState.pendingTaskSyncs.length`; missing queue
  counts as zero. Deps array extended.
- `screens/tabs/index.tsx`: pending label is `Syncing · {n}`.
- Tests: domain output carries the count; Home shows `Syncing · 1` for one
  pending unit and `Syncing · 3` with two queued task syncs (red observed
  before the fix, green after).

## Unit 3 — Perf headroom (no budget raised)

- Fresh `npm run build`: entry `441,259 / 450,000 B` gzip, raw within budget,
  44 route chunks. Step-5 additions ride in lazy chunks; headroom `8,741 B`.
- `npm run perf:login-route` cannot run in this sandbox (its spawned
  `127.0.0.1` static server never becomes reachable here — infrastructure,
  before any app code executes). The login chunk itself is `2,704 B` gzip and
  the entry stays under budget; the real transfer measurement re-runs in CI /
  on a normal host. Not claimed as a pass.

## Unit 4 — Liveness smoke (`npm run smoke:live`)

- `scripts/smoke/live-liveness.mjs` (new): `GET /`, `/login`,
  `/manifest.json` and the hashed entry JS parsed from `index.html` must all
  be `200` with non-empty bodies. Prints only status/bytes/timing. One retry
  on transport failure only (sandbox proxy drops slow responses); HTTP
  answers never retried. Entry chunk gets 120 s (1.6 MB raw).
- Observed green against production: `/` 200, `/login` 200, manifest 200,
  entry `200 1,671,234 B`. Red control: dead origin exits 1 naming each URL.

## Gate notes (this change)

- typecheck 0; lint 0 errors (152 `no-explicit-any` warnings are the
  uncommitted Sprint 108 warn-gate surfacing the tracked backlog — zero new
  warnings from this change); boundaries 0; i18n PASS (84 screens);
  secret + public-env guards PASS; full suite **153 files / 821 tests PASS**;
  QA runner re-run on final tree (see below); web export PASS.
- `check:no-raw-hex` FAILS locally only when the generated third-party
  `public/pdf.worker.min.mjs` is present (19 hits, all private-field
  identifiers in minified pdf.js). CI runs the gate before `npm run build`,
  so it never sees the file; verified PASS (350 files) with the artifact
  moved aside and restored. Authored code adds zero hex. No scanner change.
- One full-suite run showed a single unrelated failure; the immediate
  re-run was fully green (153/821) — the documented load-dependent flake
  pattern, not this change (all touched areas re-run green in isolation).

## Still blocked (owner/environment)

1. `git push origin main` refused twice (`No anonymous write access`; stored
   gh token invalid; sandbox denies the host credential socket). 8 Layers
   commits + Sprint 110 work are committed locally, ready to push.
2. Hosted seed (`20261206`) + FK repoint (`20261207`) — consent given, but
   the Supabase CLI is non-functional in this sandbox.
3. Live-URL proof of the new footer/chip, live AI answer, and device checks
   need the Vercel rebuild + hosted data.
