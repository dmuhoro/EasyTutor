# Sprint 101 — clear the remaining pilot-unlock work and drive all layers toward 90%

**Date:** 2026-11-29 · **Base:** `main` `e7e24b1`, green CI `46272762857`
**Predecessor:** `sprints/sprint_100_stitch_ui_and_staging_smoke.md`
**Spec before code.** This file is the queue; no code is written for an item
until its row below exists.

## Current truth (commands beat this text)

- `main` `e7e24b1`; CI green on `build`, `RLS matrix`, `Real stack` after a
  runner-only port-54322 retry on the exact SHA.
- Final preview APK `cf7a5ffe-9c6b-4705-bf32-3250f57750e1` was built from
  `98d6bac` **after** the UI merged; link/SHA in `README.md`; no device claim.
- Readiness (unchanged): PILOT 77.6% (`187/241`, `openP0=5`,
  `criticalNotCI=5`), V1-ACADEMIC 69.2%, V1-POLYMATH 70.4%, WORLD-CLASS 61.4%;
  all `READY=NO`.
- Staging secrets: none set. `gh secret list --repo dmuhoro/EasyTutor` shows no
  names. No Supabase token was requested or used; no permission widening.
- Completed in Sprint 100: truth/spec (#97), staging smoke workflow (#98),
  check-email screen + lazy login (#99), honest coverage ledger (#100), final
  APK publication (#101). No row promoted, no tag, no release.

## Hard limit on the 90% goal

90% **cannot** be reached for PILOT, V1-ACADEMIC, V1-POLYMATH or WORLD-CLASS
with agent work alone. The critical PILOT rows `C45`, `D02`, `D03`, `D05`,
`D10` are owner/hosted rows; `D16` is a signed provider-tier decision; device
rows need hardware. The agent can land every CI-provable row and every local
gate, then stop at an honest score. No number will be fabricated or estimated.

---

## Layer 0 — Owner inputs (Daniel-only; agent never executes or widens)

Authorise by doing, then record only by name/lookup — never paste a value into
chat, a commit, a fixture, evidence, or an echoed shell command.

1. **GitHub secrets (5 names).** In the repo settings (or `gh secret set` in
   Daniel's authenticated shell) set exactly:
   `STAGING_URL`, `STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`,
   `STAGING_TEST_EMAIL`, `STAGING_TEST_PASSWORD`.
   Supply the real staging web origin and the staging Supabase URL/anon key;
   create one dedicated auto-confirm staging test user. Then confirm by
   `gh secret list --repo dmuhoro/EasyTutor` (names only).
2. **D16 / DEC-01..DEC-05.** Ratify the proposals in
   `docs/decisions/proposals/` and sign `docs/evidence/DEC-01.md` …
   `DEC-05.md`. D16 must precede DEC-01. Record the verified Groq tier,
   token/day allowance and committed spend in `docs/evidence/daniel-D16.md`
   (the current file is explicitly a *blocked* partial sign-off). D07 must be
   resolved first. Without this, the capacity gate stays red by design.
3. **D03 staging migrations** — `supabase login`,
   `supabase link --project-ref <STAGING_REF>`,
   `supabase db reset --linked`, `npm run audit:governance`; write
   `docs/evidence/daniel-D03.md` with ref, migration count and command output,
   no credentials.
4. **D02 hosted AI proxy** — `supabase secrets set GROQ_API_KEY=<value>`,
   `supabase secrets set ALLOWED_ORIGINS=<STAGING_ORIGIN>,<PRODUCTION_ORIGIN>`
   (exact origins, no `*`), `supabase functions deploy ai-proxy`,
   `npm run check:ai-boundary`; write `docs/evidence/daniel-D02.md`.
5. **D10 auth + D05 live call** — set Supabase Auth site URL/redirect URLs,
   Google callback, pre-provision 10 auto-confirm pilot accounts, make one
   live hosted AI call, and author `docs/evidence/daniel-D10.md` and
   `docs/evidence/daniel-D05.md` personally.
6. **D04 staging web** — create the staging Vercel project from the same
   `main` SHA as the smoke run; enable deployment protection; author
   `docs/evidence/daniel-D04.md` with project name, protected URL and check URL.
7. **D01 key rotation** — rotate the exposed Stitch key at the provider and
   prove by name only in `docs/evidence/daniel-D01.md`.
8. **Device rows** — attach the Redmi via USB; `adb devices` must list it;
   install the published APK and perform the walkthrough for `D06` /
   `GT-23` / `C34`. Agent writes no device evidence it did not observe.
9. D11 stays deferred. No Supabase org-permission widening, no service-role
   token, no direct `main` push, no deploy.

After item 1, the agent runs
`gh workflow run staging-smoke.yml --ref main` and only promotes `C45`/`D03`/
`D02` on a green run URL for the exact merged SHA.

## Layer 1 — CI-provable implementation queue (agent, one PR per row)

Every row: read the real call site first; add the test at that boundary; observe
red **then** green; update the exact ratchet in the same change; full local gate
green before push; green PR head and green `main` before any promotion.

| Wave | Row / target | Real boundary | Gate and honest limit |
|---|---|---|---|
| W1 | `C13` Socratic strategy | `screens/tutor/session.tsx` currently hardcodes `isSocratic: false` in `buildSystemPrompt`; rail is `lib/api.ts` → `selectProvider` | `tests/flows/tutorSession.test.ts` mounts the real tutor route, mocks network only, asserts strategy reaches the prompt and the rail is still selected; cap/not-in-notes stay fail-closed. Claim wiring, not pedagogy quality. |
| W1 | `C16` / `GT-22` diagram scope | No shipped diagram renderer (`components/`, `screens/`, `src/`) | Record `NOT IN SCOPE` with the grep proof in evidence; **no** fake primitive, no promotion. |
| W2 | `C37` state variants | `screens/tutor/session.tsx`, `app/_layout.tsx`, `screens/tabs/index.tsx`, `screens/tabs/library.tsx` | `tests/design/states.test.ts` maps each `state-*` Stitch reference to a shipped file that handles that state, with a red control for a removed handler. This is a source-level coverage gate, not a behavioural or visual-parity claim; existing real-route tests remain the behaviour proof. |
| W2 | `GT-24`, `E15-T2`, `E15-T3`, `D12` mobile Lighthouse | `scripts/perf/lighthouse_desktop.mjs`; floor 60 from `docs/evidence/daniel-D12.md` | Add `--preset=mobile`, pin version, median of 3 runs on `/login`, fail closed on missing floor file/run error. Baseline is `/` 45, `/login` 46, so the gate is **RED**; land as report-only, out of blocking CI, never lower the floor. Green control uses a labelled fixture score, not a tuned app. |
| W3 | `GT-18`, `E16-T1`, `E16-T3` capacity | New `scripts/ops/capacity_model.mjs` | Pure integer arithmetic with provenance; unknown tier or missing provenance fails closed. Real-limits run must exit 1 at 10×200×1000 = 2,000,000 vs the recorded 200,000; keep `npm run capacity:check` **out** of blocking CI. Green control uses a labelled fixture tier. D16 owner sign-off still required for a pass. |
| W4 | `C35` UI breadth | `docs/design/stitch/coverage.json` ledger | Wave-by-wave conversion of `WIRED-PARTIAL` to `WIRED-LIVE` only when a real route/test proves it: locale selector, dark variants, desktop tutor/practice, citation modal, study packs. Each conversion needs its own red/green test and must stay under 450,000 B gzip / 733,000 B login. No pixel-parity claim. |

Forbidden in every wave: raw hex outside tokens, new user literals outside
`t()`, budget/threshold/matcher/ratchet weakening, silent drops, UI→Supabase
calls, fabricated evidence or `run:` URLs.

## Layer 2 — Final APK after each UI wave that changes app code

Only after the relevant PR head and `main` are green: EAS preview rebuild,
config-name proof and count-only bundle scan, new SHA-256, `README.md` and
evidence update in one PR. A docs-only PR does not require a rebuild.

## Layer 3 — Staging verification (after owner Layer 0)

`gh workflow run staging-smoke.yml --ref main`; then attempt `C45`, `D03`,
`D05`, `D10` with real run URLs on exact SHAs. Daniel authors the `daniel-*`
files. No token, no org widening, no fabricated device or hosted claim.

## Layer 4 — Promotion, truth and release

1. Promote **only** rows whose acceptance command is green on a named run URL
   for the exact merged SHA; regenerate `docs/READINESS.md` from the register.
2. Update `STATUS.md`, `CHANGELOG.md`, `README.md`, sprint and evidence.
3. Version bump to 1.17.0 in the same change as the verified promotion set.
4. Tag **only** after the exact owner command `TAG v1.17.0`.
5. GitHub release **only** after the exact owner command
   `PUBLISH APK PREVIEW <tag-name>` (a release creates the tag; never reverse
   the order). No such commands have been given.

## Reporting rule

Every block ends with **SAFE NOW** (proof path/run URL + exact coverage),
**BLOCKED** (owner, action, time needed) and **NOT CLAIMED**. Scores are quoted
from `npm run readiness:check`, never estimated. Stop on two identical CI
failures, suspected secret exposure, or conflicting instructions.
