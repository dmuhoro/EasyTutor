# Sprint 110 — Product aliveness (build stamp, sync count, perf headroom, liveness smoke)

**Date:** 2026-12-06
**Status:** UNITS 1–4 IMPLEMENTED (build stamp, sync count, perf headroom,
liveness smoke) — full local gate green (typecheck 0, lint 0 errors,
153 files / 821 tests, boundaries 0, i18n PASS, secret guards PASS, export
PASS, entry 441,259 / 450,000 B). Evidence:
`docs/evidence/2026-12-06-sprint110-aliveness.md`.
**Parent directive:** 7-step aliveness plan (diagnosis 2026-12-06). Steps 1–4 are
environment-blocked (gh token invalid, Supabase CLI broken in sandbox, no
Vercel rebuild yet); this sprint implements the code-owned Steps 5–7 on the
real production paths so the next deploy carries them.

## Decisions

- **Build stamp over version string.** Settings shows `Build {version} ·
  {sha} · {date}` so a stale deploy is obvious on-device. Source: generated
  `constants/buildInfo.ts` (gitignored), written by `scripts/build-info.mjs`
  from `package.json` + `VERCEL_GIT_COMMIT_SHA` (fallback: `git rev-parse
  --short HEAD`, then `local`) + build date. Wired into `prebuild` (covers
  Vercel and local `npm run build`) and `postinstall` (covers fresh clones
  for typecheck/tests). Same generated-not-committed pattern as
  `scripts/sync-pdf-worker.mjs`. Never a hardcoded string, never an
  `EXPO_PUBLIC_*` name (secret-guard stays clean).
- **Sync chip tells the pending count.** Home already shows
  offline/syncing/up-to-date from `canonical.syncState`. When
  `pendingSyncCount > 0` the label becomes `Syncing · {n}` using existing
  locale keys plus a number (no new translatable sentence).
- **Perf: hold the budget, don't chase a number.** Entry is at ~442,860 /
  450,000 B gzip. No budget raise. If measurement finds a cheap split (a
  lazy-route import pulled into the boot shell), take it; otherwise record
  headroom and stop.
- **Liveness smoke is fail-closed and out of blocking CI.**
  `scripts/smoke/live-liveness.mjs` checks `GET /`, `/login`, `/manifest.json`
  and the hashed entry JS parsed from `index.html` — all must be `200`, else
  exit 1 with the failing URL. Manual/nightly use; CI stays hermetic.

## Real boundaries touched

- `scripts/build-info.mjs` (new) → `constants/buildInfo.ts` (generated) →
  `lib/buildInfo.ts` (pure `formatBuildStamp`, tested) →
  `screens/settings/index.tsx` (footer, `t('buildStamp')`).
- `screens/tabs/index.tsx` sync chip (existing `syncStatus`, count appended).
- Locales: `buildStamp` key added to en/sw/fr (sw/fr marked DRAFT pending
  Daniel review, per Sprint 101 precedent).
- Gates honoring: `check:i18n` parity, `check:no-raw-hex` (tokens only),
  boundary validator (no new imports outside allowlist), secret guards
  (no new public-env names), entry budget ≤ 450,000 B gzip.

## Acceptance

- Settings renders `Build 1.19.1 · <sha> · <date>` from the generated file;
  red control: generated file deleted → `postinstall`/`prebuild` regenerates.
- Home chip shows `Syncing · 2` with 2 pending, `Up to date` when clean.
- `npm run smoke:live` exits 0 against the live origin, 1 on injected 404.
- Full local gate green: typecheck 0, lint 0 errors, tests, boundaries 0,
  QA runner, web export with entry ≤ budget.
