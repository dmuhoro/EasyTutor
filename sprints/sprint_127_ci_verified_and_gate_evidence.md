# Sprint 127 — Directive to-do, CI verification and Gate 5/6 evidence

**Date:** 2026-12-24
**Scope:** measurable execution of the 2026-12-24 engineering directive. Sequential
layers, no new features or UI polish while the singular hosted learner journey
(`RUNG: 2`, target 2027-01-08) is unproven.

## Measurable to-do list and milestones

| # | Layer | Task | Measurable outcome | State |
|---|---|---|---|---|
| 1 | 0 | Write today's to-do + milestones | This sprint file + `CHANGELOG.md` + `review-bundles/TODO-2026-12-24.md` | DONE |
| 2 | 1 | Merge PR #123 (`65270f8`) | PR #123 `MERGED`, `main` contains `65270f8` | **BLOCKED** — Daniel chose second-reviewer approval; `dmuhoro` authored the PR so GitHub refuses self-approval under `enforce_admins: true`. Protection untouched. |
| 3 | 1 | `git pull --ff-only origin main` in `~/workspace/projects/easytutor` | local `main` == `origin/main`, Sprint 125 desktop work preserved | **BLOCKED** on #2 (no pull performed into dirty tree) |
| 4 | 2 | Gate 5: one non-Daniel production test learner | exactly one `profiles` row, `learner`, no admin | **OWNER-BLOCKED** — requires a real non-Daniel email address (Daniel owns learner recruitment) and a reachable hosted origin |
| 5 | 3 | Gate 6: hosted reachability from a different network | `smoke:live` exit 0 + 3 curls `200` | **ORIGIN PASS / DNS FAIL** — `smoke:live` exit 0 (all 4 URLs 200) when pinned to reachable Vercel edge IP `76.76.21.98`; default DNS edge IPs blocked from all four environments. Daniel still to confirm normal DNS from a different ISP. |
| 6 | 4 | Hosted B10 learner journey | real command/output evidence + `quiz_sessions`/`user_progress` rows | **BLOCKED** on #2, #4, #7; production deployment still built from `d614de6` |
| 7 | 4 | `D05` live hosted AI | real hosted `ai-proxy` reply, rail labelled | **FAIL CLOSED (503)** — `ai-proxy/health` proves rotated Groq key is live (11 models) but none of the allowlisted models is available; owner decision on key/plan vs allowlist |
| 8 | 4 | Muse `mockSupabase` FK-equivalence `UNVERIFIED` | hosted B10 proof + FK comparison | **BLOCKED** on #6 |
| 9 | 5 | Tag / release / Linear labels | only after named checks ran + Daniel decision | **OWNER-DECISION** — `CI-verified` observation on run `51537905159` is real; no tag/release/Linear tool action taken |
| 10 | 6 | Desktop slice canonical base decision | written recommendation, no new desktop code | **PARKED** — owner decision, core journey first |
| 11 | 7 | Software Factory one real job on `v4.25.1` | governed execution with command/output evidence | **DONE** — `verify:chamber-intake` 12/0 (real IDEA job `job_c102835aa8af8ac2ad00` through `FactoryJobService`), `npm run verify` 825/825 + Layer 4 42/0, `verify:docs` 7/0; branch `docs/sprint-48-v4251-governed-job-proof` @ `92e605b` pushed |
| 12 | 8 | On-device proof | executed on Daniel's `@Xecuterr` host | **OWNER-BLOCKED** — device not visible to agent host |
| 13 | 8 | `~/Documents` third-party PDFs | 0 read or ingested | **OWNER-BLOCKED** — copyright/ownership |
| 14 | 9 | Muse verdict on the two still-open bundles | written answer | **NO** — see below |

### Muse execution verdict

**Not worth it and not permitted.** Muse `FLAG OFF` covers repo writes,
credential discovery/probing, merge/tag/release, and hosted-execution claims.
The two bundles are owner-gated decisions/executions (keys, learner recruitment,
network/deployment investigation, tag/release, desktop canonical base, SF job
authorization), not pasted-diff review. Muse remains standby review-only on
diffs Daniel pastes, with `VERIFIED FROM PASTED DIFF` / `UNVERIFIED` /
`OWNER-BLOCKED (owner: Daniel)` flags.

## Layer 1 — PR #123 CI verification (real remote checks)

`65270f8ea590a00c128dbd2ac17f089c5def55d8`, GitHub Actions run
`51537905159` (2026-12-24):

| Check | Result | Duration |
|---|---|---|
| `build` | SUCCESS | 2m29s |
| `Real stack (Supabase CLI + full e2e)` | SUCCESS | 3m31s |
| `RLS matrix (251 assertions, fail closed)` | SUCCESS | 53s |
| `Vercel – easytutor` (Preview) | SUCCESS | — |
| `Vercel Preview Comments` | SUCCESS | — |
| `Supabase Preview` | SKIPPED | — |

`gh pr view 123 --json ...` → `state: OPEN`, `mergeable: MERGEABLE`,
`mergeStateStatus: BLOCKED`, `reviewDecision: REVIEW_REQUIRED`.
`gh pr merge 123 --merge` was refused by the base branch policy. No bypass,
no protection change.

## Layer 3 — Gate 6 multi-network evidence (FAIL, hard evidence)

Tested 2026-12-24 08:08Z from four distinct execution environments:

1. Daniel's host (2026-12-23: `smoke:live` 4 failing URLs, 3 curls `000` after 15 s),
2. Agent host (`curl -4`, `curl -6`, `vercel curl`),
3. Harness `webfetch` runtime,
4. Harness Code Mode `fetch` runtime.

Control and target results (agent host):

```
DNS easytutor-ten.vercel.app -> 64.29.17.3, 216.198.79.3 (IPv4 only; IPv6 NXDOMAIN)
https://vercel.com/                  200  1.032s  64.239.109.1
https://iypolnvuwgdxzxviyxqr.supabase.co/auth/v1/health  401  0.572s  104.18.38.10
https://easytutor-ten.vercel.app/           000  12.003s (Connection timed out)
https://easytutor-ten.vercel.app/login      000  12.003s (Connection timed out)
https://easytutor-ten.vercel.app/manifest.json 000 12.002s (Connection timed out)
vercel curl https://easytutor-ten.vercel.app/  -> timeout after 25s
```

`webfetch` and Code Mode `fetch` on `/`, `/login`, `/manifest.json`: all
timed out. `vercel inspect easytutor-ten.vercel.app --scope dmuhor01` reports
deployment `dpl_H5jZUGieGdMJV9zyrjyfxpXTX7WZ` READY, built 2026-12-15 from
`d614de6` — **9 days before the Sprint 126 CI-fix commit**, so hosted proof
also requires the post-merge production deployment.

Conclusion: `*.supabase.co` and `vercel.com` are reachable, `*.vercel.app`
edge IPs are not, from any environment available to the agent. This is a
network/edge-level block, not a broken app or missing deployment. Daniel must
test from a different ISP / mobile data and check Vercel edge/domain status.

## Layer 2 — Gate 5 status (OWNER-BLOCKED)

Production Auth settings (read-only, public anon config from the deployed bundle):
`email: true`, `google: true`, `anonymous_users: false`, `disable_signup: false`,
`mailer_autoconfirm: false`. Email confirmation is therefore mandatory: a real
non-Daniel learner needs an email address Daniel controls (or an authorized Google
account). No credentials were searched for, read, pasted, or written; no fixture or
fabricated user was created.

## Layer 4 — Origin liveness PASS and `D05` FAIL CLOSED (503)

Pinning SNI/Host to reachable Vercel edge IP `76.76.21.98` makes the real
`npm run smoke:live` exit 0 (all 4 URLs 200, entry 1,689,771 B), so the deployed
origin is healthy — the remaining Gate 6 gap is DNS/edge routing from the current
networks plus the post-merge redeploy.

`GET /functions/v1/ai-proxy/health` against production returns
`{"ok":false,"error":"No allowlisted AI model is currently available for the configured key.","availableModelCount":11}` (HTTP 503):
the rotated Groq key is live, but `llama-3.1-8b-instant` / `llama-3.3-70b-versatile`
are not on it. This is a genuine production blocker for hosted tutor replies.

## Layer 5 — Software Factory `v4.25.1` real governed job (DONE)

Verified on `c01546b` (`v4.25.1` release line), no new gates, no features:
`npm run verify:chamber-intake` 12/0 with real bounded IDEA intake
`job_c102835aa8af8ac2ad00` through the existing `FactoryJobService` writer,
deterministic task document, 8 named fail-closed refusals; `npm run verify`
825/825 tests + build + Layer 4 42/0; `npm run verify:docs` 7/0;
`npm run verify:secrets` PASS. Model-driven `ExecutionLoopService.run` remains
credential-gated (ADR-011); hosted `sf-linux-verify` is offline. Recorded in
Software Factory `sprints/sprint-48-v4251-governed-job-proof.md`,
`docs/evidence/2026-12-24-v4251-governed-job.md`, `CHANGELOG.md`, branch
`docs/sprint-48-v4251-governed-job-proof` @ `92e605b` pushed and remote ref verified.

## What this new operating context changes

- **Authority widened, protection intact:** Daniel authorized merge, Gate 5 and Gate 6
  execution, but chose a *second reviewer* over weakening `main` protection. Governance
  holds: no temporary review-count reduction, no `--admin` bypass.
- **Measurable delivery contract:** every item now has a binary, command-backed outcome;
  each completed layer gets its own commit, pushed branch, sprint record, CHANGELOG entry,
  and `AI-Assisted:` footer. Unverified claims are forbidden.
- **Ecosystem capability after this layer:** green CI on `65270f8` + proven production
  origin liveness + canonical `hs-math` DB seed + one real SF governed job are in place.
  Once Daniel (a) gets PR #123's second approval and merges, (b) provides the dedicated
  non-Daniel learner email and confirms it, (c) rotates Groq to a key with allowlisted
  models, and (d) confirms normal DNS from another ISP, the ecosystem can execute and
  prove the complete hosted B10 learner journey → close Muse FK equivalence → earn
  truthful `CI-verified` / `Hosted-verified` labels, tag/release, and only then open the
  parked desktop canonical-base decision. It is **not yet capable** of autonomous
  model-driven SF jobs (no model credential), on-device proof (device only on Daniel's
  host), or ingesting `~/Documents` third-party PDFs (owner blocked).

## Honest handover

- **Now safe:** PR #123 CI green on `65270f8`; multi-row PostgREST write
  boundary, entry budget, focus-scoped feedback modal, canonical `hs-math`
  migration applied and verified read-only; origin liveness proven; Gate 6 DNS
  failure and `D05` 503 characterized with command/output evidence.
- **Still open:** second reviewer approval + merge + local fast-forward,
  Gate 5 real non-Daniel learner email, normal-DNS Gate 6 from a different ISP
  + post-merge deploy, `D05` Groq key/allowlist decision, hosted B10, Muse FK
  equivalence, tag/release/Linear labels, one SF `v4.25.1` job, desktop canonical
  base, on-device proof.
- **Zero claims** of hosted learner journey, working hosted AI replies, paying
  users, revenue, or release.

Evidence:
[`docs/evidence/2026-12-24-ci-verified-and-gate6-network.md`](../docs/evidence/2026-12-24-ci-verified-and-gate6-network.md),
[`docs/evidence/2026-12-24-origin-liveness-and-d05.md`](../docs/evidence/2026-12-24-origin-liveness-and-d05.md).
