# Sprint 103 — Close remaining cross-device and tracked debt

Date: 2026-12-02. This spec precedes implementation for the open G-15/G-18/
G-19/G-23 items and partial G-24/G-26/G-27/G-28 work identified in the
Completion Tracker.

## Objective

Close credential-free, engineering-controlled parts of G-15, G-18, G-19, and
G-23, then reduce and accurately measure remaining G-24/G-26/G-27/G-28 debt.
Never represent device, browser, visual review, or live-data proof as passed
without that proof.

## Acceptance

1. Desktop route ownership is explicit and routed; desktop pointer/keyboard
   interactions and minimum layout constraints have automated evidence. If
   proprietary Stitch designs are unavailable, document that limitation and
   close only the code-verifiable portion of G-15.
2. The PWA installability score is reproducible, manifest screenshots meet
   platform requirements, and installability is tested from the built export.
3. Interactive controls expose accessible names/roles/states and meet an
   enforced 44 CSS px touch target on learner-facing screens. Automated checks
   cover the actual shipped component path; visual/assistive-technology checks
   are separately identified.
4. Duplicate route families have one canonical owner or an explicit compatibility
   redirect; dead routes are archived with history preserved.
5. G-24/G-26/G-27/G-28 are remeasured, reduced with scoped changes, and left
   open only where remaining work is accurately identified.
6. Update `docs/COMPLETION_TRACKER.md`, `STATUS.md`, `CHANGELOG.md`, sprint and
   evidence records. Full verification is run on the final worktree.

## Guardrails

- Preserve current uncommitted Sprint 102 verification changes.
- No new `any`; no UI database calls; governed ownership and portal rules apply.
- Do not invent an empty or simulated network/device metric to satisfy a debt
  count. Fail closed or expose unavailable state.
- Archive duplicate screens using `git mv`; retain behavior only through an
  explicitly tested canonical route/redirect.

## Layer 1 — route ownership and screen wiring

- `app/settings.tsx` owns `screens/settings/index.tsx`.
- `/library` and `/progress` are tabs backed by `screens/tabs/library.tsx` and
  `screens/tabs/progress.tsx`.
- `/setup-wizard` is backed by `screens/setup-wizard/index.tsx`.
- The five unreferenced duplicates were moved to `archive/screens/` with
  `git mv`. The real setup wizard now persists its goal to the local roadmap
  store; route tests cover setup completion and all canonical owners.
- Targeted verification: 14 tests across six files passed; typecheck and
  architecture boundary validation passed.

## Layer 2 — G-15 desktop routes and interactions

- Mapped the existing responsive practice and tutor routes in the design
  coverage ledger and added assertions for both real route wrappers.
- Added desktop hover and `:focus-visible` states, respecting reduced-motion
  preferences. Added a desktop-only Playwright check to CI.
- Verification: route/shell/Stitch tests 15/15; Playwright desktop Chromium
  1/1 at 1280×800; web export, typecheck, and no-raw-hex scan passed.
- Scope is precise: shared responsive routes and browser interactions are
  proven; dedicated desktop-only visual compositions and pixel parity remain
  outside the G-15 route/hover acceptance and are not claimed.

## Layer 3 — G-18 PWA installability assets

- Added captured signed-out screenshots at 390×844 and 1280×800 and linked
  them as `narrow` and `wide` manifest screenshots.
- Added `pwa:capture` and a deterministic exported-artifact `pwa:audit`; CI
  runs the audit and mobile Playwright verifies both screenshot HTTP assets.
- Verification: audit checks pass; built-export mobile smoke 9/9 passed.
- Remaining boundary: no Lighthouse PWA score, physical-device install, or
  browser install prompt was measured.

## Layer 4 — G-19 web target sizing

- Added shared 44×44 CSS px minimums for rendered web links, buttons, and
  form controls. Desktop Playwright checks every visible control on `/login`.
- Verification: desktop Chromium interaction/target test passes at 1280×800.
- Added named regions to root-level status banners. Axe waits for hydration and
  reports 0 violations across 48 checks of `/`, login, study, and quiz at
  360/390/768/1280 px.
- Partial: native iOS/Android targets, every learner route, and native
  assistive-technology review remain unverified.

## Layer 5 — measured remaining debt (not closed)

- G-24 current TypeScript AST measure: 110 `any` type keywords in 56 files
  across the shipped source roots. Raw text scanning is not comparable because
  it counts comments and prose.
- G-26 remains at 98 visible string literals in 37 component TSX files outside
  the existing `app/` + `screens/` scanner coverage.
- G-27 still has simulated device fallback data and resource usage values; these
  need a separately specified fail-closed API change.
- G-28 is 114 ESLint warnings and 13 dependency-cruiser orphan warnings.
- These values are preserved as open debt; Sprint 103 does not claim they are
  cleared.

## Final verification record

- Typecheck 0 errors; lint 0 errors / 114 warnings; Vitest 135 files / 749
  tests.
- Boundary audit and full QA runner pass; web export/PWA audit pass.
- Mobile smoke 9/9, desktop interaction 1/1, and hydrated axe suite 48/48.
- Full details and environment limitation are recorded in
  `docs/evidence/sprint103-final-verification.md`.
