# Sprint 100 — Stitch UI upgrade, staging smoke, corrected execution prompt

**Date:** 2026-11-29 · **Base:** `main` `7e2838d`, CI run `46258840458` green
on `build`, `RLS matrix`, `Real stack`. **Spec before code.**

## Owner request that changes the plan

1. Wire the downloaded Stitch screens into the product and improve its
   appearance — a complete UI upgrade.
2. The **latest shipped version must contain the new Stitch screens**.
3. Create the missing `staging-smoke.yml` workflow.
4. Execute the Claude prompt only after correcting it with the statements we
   agreed: current SHA/APK truth, staging ref/URL without a token, capacity
   check kept out of blocking CI, Lighthouse floor never lowered, no GitHub
   release without the exact owner command, and **the final APK rebuild after
   the UI lands** (not before).

## Owner facts supplied this session

- Staging ref: `iatzrqsjgtqamtdkxnuq`; staging URL:
  `https://iatzrqsjgtqamtdkxnuq.supabase.co`.
- The agent receives **no Supabase token** and must not request or use one.
  `supabase projects list` still shows only production `easytutor`; the local
  link file is still production. No `link`, `db push`, `secrets set` or
  `functions deploy` from this checkout.
- `gh secret list --repo dmuhoro/EasyTutor` currently shows **no** staging
  secrets. The smoke gate must therefore fail closed until Daniel sets the five
  names; this is reported, not worked around.

## Truth corrections to the inherited prompt

- Current `origin/main` is `7e2838d` (not `b133530` or `3a58787`).
- A config-complete preview APK **already exists** (`093a6494`, link + SHA in
  `README.md`). It predates the UI upgrade, so it is superseded by a final
  rebuild after the UI merges; no claim that it contains the new screens.
- `.github/workflows/` contains only `ci.yml` and `flake-proof.yml`; the
  addendum's `gh workflow run staging-smoke.yml` would have failed. The
  workflow is now a Sprint 100 deliverable.
- The inherited prompt's "start the EAS build first" is **overridden**: the
  final build follows the UI merge so the shipped APK contains the new screens.
- `npm run check:ai-boundary` is the package script name for the boundary check.
- GitHub releases create tags: no release and no `v1.17.0` tag without the
  owner's exact commands.

## Execution layers (dependency order)

1. **Truth and spec** (this file, `docs/handoffs/EXECUTIVE_PROMPT_S100.md`,
   STATUS/CHANGELOG). No product code.
2. **Owner inputs** (Daniel): the five GitHub secret names, D16 tier/cap
   decision, manual Google sign-in check and `daniel-D10.md`, Redmi attachment
   for `D06`/`GT-23`/`C34`. D11 stays deferred. No Supabase permission widening.
3. **Agent implementation**:
   - `staging-smoke.yml` + a fail-closed smoke script with red/green proof.
   - An honest Stitch coverage map (`docs/design/stitch/coverage.json`) and a
     test that fails on missing/mapped-to-missing entries. Manifest parity alone
     is not a coverage claim.
   - Wire the highest pilot-value Stitch screens into real routes using existing
     tokens and components; no raw hex, no new heavy dependency, no budget
     raise, no claim of pixel parity.
   - Real-route state variants from the Stitch state exports, with red controls.
   - Lighthouse mobile preset with median-of-3 baseline and floor 60; never
     lower the floor, never tune to pass.
   - Deterministic capacity model that fails closed on current tier; `D16`
     decision required before a pass.
   - `C13` Socratic wiring only on the real tutor route; `C16`/`GT-22` only if a
     diagram primitive actually ships.
4. **Final APK** after the UI work is merged and `main` is green: rebuild EAS
   preview, verify config by count only, scan bundle, publish updated link/SHA.
5. **Release and truth**: promote only on a green run URL for the exact merged
   SHA; regenerate `docs/READINESS.md`; truth files and version bump; tag only
   on `TAG v1.17.0`.

## Per-change gate

`npm run typecheck`, `npm run lint`, `npm test`, boundary validator,
`npm run check:ai-boundary`, `node scripts/qa/qa_runner.js`, `npm run build`,
`npm run perf:budget`, `npm run perf:login-route`, `npm run e2e:smoke`,
`npm run readiness:check`. Full local gate green before push; PR-head and
`main` green before any promotion or release claim. Exactly one concern per
commit. Every new gate gets an observed red control and a green control. No
test, threshold, matcher, timeout, budget or suite ratchet is weakened; a new
test updates the count ratchet in the same change.

## Acceptance for this sprint

- Corrected executive prompt committed and followed.
- `staging-smoke.yml` exists, fails closed without secrets, and is documented.
- Stitch screens are wired into real routes with named evidence; no visual
  parity claim; bundle budgets still green.
- Final APK is rebuilt after the UI merges and published from `README.md`.
- No row promoted on a weak gate; no release/tag without exact owner commands.
