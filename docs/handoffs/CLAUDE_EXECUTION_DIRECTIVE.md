# Directive to hand to Claude — EasyTutor weekend unlock

**Superseded for execution by** `docs/handoffs/EXECUTIVE_PROMPT_S100.md`, which
carries the corrected SHA/APK truth, the supplied staging ref/URL without a
token, the final-APK-after-UI ordering, and the new Stitch UI objective. This
file remains the historical directive that produced the prompt.

Paste this whole file to Claude. It already knows nothing about this repo; give
it this context and ask it to return **one executive prompt** that OpenCode can
execute against `/home/daniel-muhoro/workspace/projects/easytutor`.

---

You are being asked to write an **executive prompt**, not to execute it. The
recipient is an AI coding agent working in the EasyTutor repository at
`/home/daniel-muhoro/workspace/projects/easytutor`. Your prompt must be precise,
ordered by dependency, and must repeat the safety constraints verbatim enough
that the executing agent cannot drift from them.

## Product and current truth

EasyTutor is an Expo/React Native + Supabase + Vercel AI tutoring app. It has a
153-row readiness register at `docs/readiness/register.json` and a generated
report at `docs/READINESS.md`. Current generated state on `main` `3a58787`:

- PILOT **77.6%**, `openP0=5`, `criticalNotCI=5`, `READY=NO`.
- V1-ACADEMIC 69.2%, V1-POLYMATH 70.4%, WORLD-CLASS 61.4%, all `READY=NO`.
- 108 rows `VERIFIED-IN-CI`; 45 not CI (24 MISSING, 13 PARTIAL, 8 VERIFIED-LOCAL).
- The five PILOT critical rows are `C45`, `D02`, `D03`, `D05`, `D10`. Four of
  them (`D02`, `D03`, `D05`, `D10`) are critical in **every** milestone, so they
  are the real unlock.
- Latest green CI: PR head `3eb68c3` run `46244581622`; `main` `3a58787` run
  `46244904790`, both green on `build`, `RLS matrix`, `Real stack`.

## Owner-blocked facts (do NOT tell the agent to fake these)

- `supabase orgs list` returns HTTP 403 `organizations_read`; only the
  production project `easytutor` exists. Staging (`C45`/`D03`) needs owner-side
  org/billing permission.
- `gcloud` is absent; no Google OAuth console access. No targeted Supabase
  auth-config write exists; a blanket `config push` would change 19 unrelated
  production settings and was refused (`D10`).
- No signed-in live test user and no service-role path for an app-path AI call
  (`D05`). `D02` is `VERIFIED-LOCAL` from a hosted CORS read-back and cannot be
  `VERIFIED-IN-CI` without putting production credentials in CI — do not do it.
- No device is attached (`adb devices` empty); no APK from this tree exists.
  EAS is authenticated; a preview build died at a 1,800 s client timeout while
  uploading a 417 MB archive.
- Recorded Groq limits give 200,000 tokens/day ÷ ~1,000 tokens/call = 200
  calls/day org-wide = **20 calls/learner/day at 10 learners**, against a
  ratified 200/learner/day. `D16` must choose a tier before capacity can pass.
- `D11` is deferred by the owner. No legal review gate file.
- Tag `v1.17.0` requires the owner's exact reply `TAG v1.17.0`.

## Non-negotiable rules the executive prompt must carry

1. Read `CONSTITUTION.md`, `STATUS.md`, `AGENTS.md`, ADRs, and the sprint spec
   before editing. Spec first; no code without a spec entry.
2. Fail closed. No silent drops. Enforcement at the real boundary, verified
   against code before insertion. Proof must exercise the real path.
3. Never fabricate evidence, `run:` URLs, `daniel-D##.md` gate files, screenshots
   or axe results. A `VERIFIED-IN-CI` promotion requires a real green run URL.
4. Never weaken a test, threshold, matcher, timeout, budget or suite ratchet to
   go green. Every new gate needs an observed red control and a green control.
5. No secret, token, credential, learner datum, billing field or secret
   fingerprint in chat, repo, fixtures or evidence. Prove names and lookups,
   never values.
6. Docs move with code: sprint spec, `docs/evidence/`, `STATUS.md`,
   `CHANGELOG.md`, `README.md` in the same change.
7. One concern per commit; full local gate green before push; PR-head CI green
   and `main` CI green before promotion or release claims. No tag without the
   exact owner command.
8. Archive, never delete. No direct UI-to-Supabase calls; governed layer only.

## The four layers your executive prompt must order

1. **Owner unblocks** — staging Supabase (org 403), Google OAuth callback,
   live test user, D02 policy decision, provider-tier choice. These are
   blocking and cannot be executed by the agent; the prompt must request them
   explicitly rather than invent gate files.
2. **Agent implementation** — missing acceptance targets whose capability is
   real: `C35` Stitch coverage test, `C37` state-variant test, a fail-closed
   mobile Lighthouse preset with median-of-3 baseline and the approved 60
   floor (`docs/evidence/daniel-D12.md`), a deterministic capacity model that
   fails closed on the current tier, `C13` only after wiring the orphaned
   Socratic helper into the real tutor route, and `C16`/`GT-22` only if a
   diagram primitive is actually shipped. Each needs red/green proof and CI.
3. **APK and web download** — add `.easignore` to shrink the 417 MB archive,
   build an Android preview APK with a long enough window, publish the
   artefact as a web-downloadable link (GitHub release asset if the EAS URL is
   auth-gated), then record that device walk `D06`/`GT-23`/`C34` remains blocked
   until a device is attached.
4. **Release and truth** — promote only rows with real green CI evidence,
   regenerate `docs/READINESS.md`, update truth files, version bump, and tag
   `v1.17.0` only on the exact owner instruction.

## Output required from Claude

Return a single executive prompt addressed to the executing agent. It must:
open with the current truth and the blocking owner actions; order the four
layers by dependency; state the eight non-negotiable rules; name the exact
commands/gates for each layer; require red/green evidence and green PR-head plus
green `main` before any promotion; and end with an explicit list of what the
agent must **not** claim. Do not include any credential value.
