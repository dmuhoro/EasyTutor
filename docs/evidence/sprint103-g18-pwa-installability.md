# Sprint 103 — G-18 PWA installability assets

Date: 2026-12-02

## Implementation

- Added real signed-out `/login` screenshots for narrow (390×844) and wide
  (1280×800) form factors in `public/screenshots/`, referenced by the web app
  manifest with accurate dimensions, MIME type, form factor, and labels.
- Added `npm run pwa:capture` to regenerate the captures from the built export.
- Added `npm run pwa:audit`, which checks manifest name/scope/display, required
  icon dimensions, screenshot files/dimensions/aspect ratio, manifest linkage,
  and service-worker presence in `dist/`.
- CI runs the deterministic asset audit after web export. The mobile browser
  smoke also fetches both manifest screenshot assets and checks their MIME type.

## Evidence

- `npm run build` completed and copied public assets into `dist/`.
- `npm run pwa:audit`: all eight asset/manifest checks passed.
- `npm run e2e:smoke`: 9/9 passed at 390 px, including screenshot asset HTTP
  checks, manifest, service worker, icons, route/deep-link and SPA fallback.

This proves installability prerequisites in the exported app. It does not claim
a Lighthouse PWA score, a browser install prompt, or physical-device install.
