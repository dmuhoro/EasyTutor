# Sprint 99 — four layers to unlock the pilot (spec, then execution)

**Date:** 2026-11-29 · **Base:** `main` `3a58787` (CI `46244904790` green)
**Owner request:** clear the rows that unlock everything; execute everything
agent-feasible in parallel; produce a web-downloadable Android APK; write a
directive for Claude that yields an executive prompt for the four layers.

## Premise verified against code and CLI (no claim without lookup)

- The five PILOT critical rows are `C45`, `D02`, `D03`, `D05`, `D10`.
  Four of them (`D02`, `D03`, `D05`, `D10`) are also critical in **all four**
  milestones. Clearing them is the true unlock.
- None of the five is agent-clearable from this shell:
  `organizations_read` is HTTP 403 and only the production project exists;
  `gcloud` is absent and no targeted auth-config write exists; no live signed-in
  user or service-role path exists; `D02` is honestly `VERIFIED-LOCAL` because
  CI has no production credentials. Authority does not create those facts.
- Agent-feasible work is therefore the **supporting** layer: missing acceptance
  scripts/tests, an APK build, and the governance/handoff layer. These are
  real work but do **not** promote a critical row by themselves.
- No device is attached (`adb devices` empty) and no APK exists from this tree.

## The four layers

### Layer 1 — Owner unblocks (blocking, not agent-feasible)
Rows `C45`/`D03`, `D10`, `D05`, `D02` policy, `E16-T1`/`D16`, plus `D01`,
`D06`, `D08`, `D11`–`D15`. Requires owner access, a live user, a decision, or
a deferred legal review. **No gate file is fabricated for these rows.**

### Layer 2 — Agent implementation (parallel, spec'd here)
Acceptance targets that are missing or weak but whose underlying capability is
real or implementable without owner facts:
- `tests/design/stitchCoverage.test.ts` (`C35`) — `docs/design/stitch/manifest.json`
  exists; test must fail on an injected missing screen before it proves coverage.
- `tests/design/states.test.ts` (`C37`) — state-variant coverage against the
  existing design manifest/tokens, not a screenshot claim.
- Mobile Lighthouse preset (`GT-24`, `E15-T2`, `E15-T3`) — the current script
  rejects `--preset` as an unknown argument. Add a fail-closed mobile preset,
  record a median-of-3 baseline, and enforce the **approved** floor of 60
  (`docs/evidence/daniel-D12.md`), then ratchet to 80 only after 60 is green.
  With the recorded baseline (`/` 45, `/login` 46) the gate is expected to fail
  honestly; it must not be tuned to pass.
- `scripts/ops/capacity_model.mjs` (`E16-T1`, `GT-18`) — deterministic integer
  model with explicit learner count and the recorded D07 limits. It must fail
  closed with a named shortfall under the current tier; `D16` must choose a tier
  before a pass is claimable.
- `tests/flows/tutorSession.test.ts` (`C13`) — only after wiring the orphaned
  `src/domain/learning/socratic.ts` into the real tutor route; a test of the
  helper alone would not exercise the learner path.
- `tests/flows/diagramPrimitive.test.ts` (`C16`, `GT-22`) — only if a diagram
  primitive is actually shipped; otherwise the feature is the work, not a test.

Each item needs: red control, green control, full local gate, PR-head CI green,
`main` CI green. No threshold, matcher, budget or test is weakened.

### Layer 3 — APK + web download + device proof
- Add `.easignore` so the 417 MB archive (dominated by `node_modules` and build
  caches) shrinks to the shipped source and assets.
- Run a cloud `eas build -p android --profile preview` with a window long enough
  to finish; record the build id and artefact URL (never a credential).
- Make the artefact **web-downloadable** and publish the link from the repo;
  if the EAS URL is auth-gated, attach the APK to a non-version GitHub release.
- Device walk (`D06`, `GT-23`, `C34`) stays blocked until a device is attached;
  no device claim is made from a build alone.

### Layer 4 — Release and truth
Register promotion only on real green `run:` URLs, regenerate `docs/READINESS.md`,
update `STATUS.md`, `CHANGELOG.md`, `README.md`; version bump and annotated tag
`v1.17.0` **only** after the owner's exact `TAG v1.17.0` instruction.

## Acceptance for this sprint

- Spec and Claude directive committed before implementation.
- `.easignore` added; APK build attempted with a sufficient window; outcome
  (including failure) recorded truthfully.
- Every implemented gate has a red control and a green control; no row is
  promoted on a weak or tautological gate.
- Full local gate green before each push; PR-head and `main` CI green before
  any promotion or readiness claim.
