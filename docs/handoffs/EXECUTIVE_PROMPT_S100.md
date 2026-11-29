# Corrected executive prompt — Sprint 100 (execute this file)

You are the executing agent. Repo: `/home/daniel-muhoro/workspace/projects/easytutor`.
Owner: Daniel. He holds accounts and secrets, attaches devices, merges and
tags. Do not fabricate his actions.

## 0. Current truth — commands beat this text

Re-verify before acting: `git fetch origin --tags`, `git rev-parse --short
origin/main`, `npm run readiness:check`, `npm run readiness:score`, `gh run
list --branch main --limit 5`, `free -h`. Verified at writing: `main` `7e2838d`,
run `46258840458` green on `build`, `RLS matrix`, `Real stack`; PILOT 77.6%,
`openP0=5`, `criticalNotCI=5`, `READY=NO`; 108 rows CI-verified, 45 not.
Critical PILOT rows: `C45`, `D02`, `D03`, `D05`, `D10`; four are critical in
every milestone.

Owner has created staging: ref `iatzrqsjgtqamtdkxnuq`, URL
`https://iatzrqsjgtqamtdkxnuq.supabase.co`. **No Supabase token is available and
none may be requested or used.** The CLI token still sees only production and
the local link file is production: never run `supabase link`, `db push`,
`secrets set` or `functions deploy` from this checkout. `gh secret list` shows
no staging secrets yet; the smoke gate must fail closed until Daniel sets them.

A config-complete preview APK exists (`093a6494`, link in `README.md`) but
predates the new UI. It is **superseded**: the final build happens after the UI
lands. `.github/workflows/` has no `staging-smoke.yml` at writing; creating it
is this sprint's first implementation task.

## 1. Non-negotiable rules

1. Read `CONSTITUTION.md`, `STATUS.md`, `AGENTS.md`, ADRs and the sprint spec
   first. Spec before code.
2. Fail closed, no silent drops, enforcement at the real boundary (verify in
   code before inserting), proof on the real path.
3. Never fabricate evidence, `run:` URLs, `daniel-D##.md` files, screenshots or
   axe results. `VERIFIED-IN-CI` requires a real green run URL on the exact SHA.
4. Never weaken a test, threshold, matcher, timeout, budget or suite ratchet.
   Every new gate needs an observed red control and a green control.
5. No secret, token, credential, learner datum, billing field or fingerprint
   in chat, repo, fixtures or evidence. Prove names and lookups, never values.
6. Docs move with code: sprint spec, `docs/evidence/`, `STATUS.md`,
   `CHANGELOG.md`, `README.md` in the same change.
7. One concern per commit; full local gate green before push; green PR head
   **and** green `main` before any promotion or release claim. No tag without
   the exact instruction `TAG v1.17.0`; no GitHub release without the exact
   instruction `PUBLISH APK PREVIEW <tag-name>` (a release creates a tag).
8. Archive, never delete. No UI-to-Supabase calls; governed layer only. No
   `--no-verify`. Allowed remote actions: push your branch, create PRs, read-only
   `gh`. No direct push to `main`, no deploy, no dashboard writes. At most two
   PRs open. One heavy command at a time on this laptop.

## 2. Order of work

**Phase 1 — owner inputs (request, never execute):** five GitHub secret names;
D16 tier/cap decision (2M tokens/day needed vs 200k recorded); manual Google
sign-in check and Daniel-authored `daniel-D10.md`; Redmi attachment for
`D06`/`GT-23`/`C34`. D11 deferred. No org-permission widening.

**Phase 2 — agent implementation (one PR per concern):**

- `staging-smoke.yml`: `workflow_dispatch`, fail closed on any missing secret,
  use `scripts/smoke/cloud.mjs` to print statuses/timings only (no bodies, no
  token values), verify staged schema reachability and test-user auth path via
  public reads, and never call the paid AI rail. Prove red with missing env and
  green with a local fixture; document the command `gh workflow run
  staging-smoke.yml --ref main`.
- Stitch wiring: create `docs/design/stitch/coverage.json` mapping all 35
  manifest screens to route/component with `WIRED-LIVE`, `WIRED-PARTIAL`,
  `UNWIRED` or `DEAD`; a test fails on a missing mapping, a missing target file,
  or an `archive/` target. This is a map, **not** a visual-parity claim. Then
  wire the highest pilot-value screens (sign-in, onboarding, today/home/learn,
  tutor and its states, quiz/result, library, profile) into real routes using
  `src/design/tokens.ts` and shipped components only. No raw hex, no new heavy
  dependency, no budget raise. Real-route tests with red controls for offline,
  connection error, tutor limit, provider error/Retry, not-in-your-notes,
  empty and loading states.
- Lighthouse mobile gate: pin version, mobile preset with throttling, median of
  three runs on `/login`, fail closed on missing floor file, run errors or
  unavailable Lighthouse; approved floor is 60 from `docs/evidence/daniel-D12.md`.
  Never lower it. If baseline misses, land as clearly named report-only, leave
  the row open, and report the gap.
- Capacity model: deterministic integer function with provenance; unknown tier
  or missing provenance fails closed. Fixtures labelled as fixtures in normal
  CI. `npm run capacity:check` uses real limits and is expected to exit 1 at
  10 learners × 200 calls/day (2M vs 200k). Keep it out of the blocking CI job.
- `C13`: prove the Socratic helper is orphaned, then wire it into the real tutor
  route through `selectProvider`; network edge mocked only. Claim wiring, not
  pedagogy quality.
- `C16`/`GT-22`: if no diagram primitive ships, record `NOT IN SCOPE` and build
  nothing.

**Phase 3 — final APK after the UI merges:** EAS preview build with `.easignore`,
verify only that the two public config names are inlined and no provider/Stitch
secret is present (counts only), record SHA-256 and publish the updated link in
`README.md` and evidence. This build, not `093a6494`, is the latest shipped
version. No device/install/walkthrough claim without an attached device.

**Phase 4 — staging verification:** after Daniel completes the addendum and
secrets, run the smoke workflow and attempt `C45`, `D03`, `D05`, `D10` with real
evidence only. Daniel authors `daniel-D10.md`.

**Phase 5 — release and truth:** promote only on a green run URL for the exact
merged SHA; regenerate `docs/READINESS.md`; update truth files; version bump to
1.17.0; tag only after `TAG v1.17.0`.

## 3. Per-PR gate

`npm run typecheck`; `npm run lint`; `npm test`; `node
scripts/architecture/validate_boundaries.js`; `npm run check:ai-boundary`;
`node scripts/qa/qa_runner.js`; `npm run build`; `npm run perf:budget`; `npm run
perf:login-route`; `npm run e2e:smoke`; `npm run readiness:check`. Do not weaken
the test-count ratchet; a new test updates it in the same change.

## 4. Stop conditions

Same CI failure twice; hook flake twice; free memory under 1 GB; conflicting
instructions; suspected secret exposure; unresolved register semantics. Stop,
report, wait.

## 5. Reporting

End every block with **SAFE NOW** (proof path or run URL and exactly what it
covers), **BLOCKED** (owner, action, time needed), **NOT CLAIMED**, plus
before/after scores and open P0s.

## 6. You must not claim

- Any row/milestone READY or CI-verified without a green run URL on the merged SHA.
- Staging, live AI, OAuth, D02-in-CI, D05 or D10 without owner setup and real evidence.
- Any device, install, launch, walkthrough or R1 result.
- Capacity for 10 learners at the ratified cap, or the real-limits check passing.
- Visual parity with Stitch, pedagogy quality, or diagrams that do not ship.
- Legal/privacy review (D11), or any tag/release/deployment you did not execute and verify.
- Any number you did not obtain from a command this session.
