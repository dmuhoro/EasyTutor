# SWE web verification — local export + production baseline (2026-12-08)

Local proof only unless stated. No hosted write, no secrets, no device.

## What was executed

1. `npm run build` (production web export, post cross-link HEAD `592f36a`
   + spec commits): exit 0. `dist/` written, PWA copies + manifest /
   service-worker injection applied.
2. Route-shipment check: `dist/_expo/static/js/web/` contains
   `SweDrillScreen-d92a0cb6f7b27d6c4d8b124c7e74f976.js` — the governed SWE
   drill ships as its own lazy chunk (never in the entry chunk; no budget
   impact). Explore cross-link (`screens/explore.tsx` conditional) is covered
   by `tests/screens/explore-swe-crosslink.test.ts` 3/3.
3. `npm run smoke:live` against `https://easytutor-ten.vercel.app` (this
   session, pre-push baseline):
   - `PASS 200 1990B 1281ms /`
   - `PASS 200 1990B 573ms /login`
   - `PASS 200 989B 498ms /manifest.json`
   - `PASS 200 1680429B 4838ms /_expo/static/js/web/entry-d362d354050969b171bc446497e33a9c.js`
   - `[LIVENESS] all systems reachable`

## Reading of the result

- Local web verification of the SWE university + explorer path: **PASS**
  (export clean, drill chunk ships, routing proven by screen tests).
- Production serves the **pre-push** bundle (`entry-d362d354…`, built before
  all ten SWE commits). SWE routes are therefore **not live on the URL yet**;
  live-URL proof of `/swe/drill` and the explorer SWE cards is blocked on the
  owner push + Vercel rebuild, then re-running `smoke:live`.

## On-device verification: BLOCKED (host-side)

- `adb devices` inside this sandboxed session returns an empty list (checked
  twice, daemon starts cleanly). The sandbox cannot see host USB, so the
  owner must resolve visibility on the host first.
- Host-side runbook (owner): `adb devices` must list the device (enable USB
  debugging, accept the on-phone RSA prompt, try another cable/port if
  absent). Then: install the Expo Go / dev build, open the production URL or
  local server, walk University → School of Software Engineering → unit →
  module → drill → persisted score, plus one explorer SWE card → drill;
  screenshot each step and record in a dated `docs/evidence/` file.
- Until the device is visible here, no on-device claim is made.

## Still open

Push (10 local commits, owner), hosted seed apply (`20261208`/`20261209`),
B10 hosted quiz-write proof (test user), Vercel rebuild + live SWE route
smoke, on-device walk.
