# Sprint 103 — G-15 desktop route and interaction evidence

Date: 2026-12-02.

## Route mapping

- `/practice` is owned by `app/practice/index.tsx` and lazy-loads
  `screens/practice/index.tsx`.
- `/tutor/session` is owned by `app/tutor/session.tsx` and lazy-loads
  `screens/tutor/session.tsx`.
- `tests/architecture/canonical-screen-routes.test.ts` pins both route owners.
- `tests/smoke/routes.smoke.test.tsx` mounts the real lazy route targets; the
  responsive tab shell layout remains covered by `tests/navigation/desktop-shell.test.tsx`.

## Browser interaction check

Added pointer hover, keyboard focus-visible, and reduced-motion behavior to
`global.css`. The Playwright desktop project opens the exported app at 1280 px,
checks the visible login surface, asserts the Sign In control changes computed
style on hover, verifies a visible keyboard focus outline, and rejects
horizontal overflow.

Command: `npm run test:e2e:desktop` — **1 passed** on desktop Chromium at
1280×800. `npm run build`, `npm run typecheck`, and the raw-hex scanner passed.

This closes responsive route and interaction verification. It does not claim
pixel parity with the Stitch references, a desktop-only tutor/practice UI, or a
live authenticated learner session.
