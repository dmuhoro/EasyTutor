# SWE drill e2e — 2026-12-10 (spec delivered, execution blocked)

**Deliverable:** `tests/e2e/sweDrill.demo.spec.ts`, registered in
`playwright.demo.config.js` (`testMatch`), run via `npm run build` then
`npm run e2e:full`. Dev-only test tooling, excluded from the hermetic
`npm test` suite by the existing `**/tests/e2e/*.spec.ts` exclude.

## Journey covered (one file, serial)

1. `sign-up creates a real session` — real sign-up against the local stack,
   lands on `/onboarding` (mirrors `automotiveFlow.demo.spec.ts`).
2. `drill answers the first recall challenge and advances` — onboarding
   fast-forward fixture (waits for the app's async default-profile row,
   upserts `onboarding_complete: true`, asserts it, reloads; clears the
   boot-sync banner through its own Retry recovery), then `GET /swe/drill`:
   asserts `Today's SWE` + the first pack prompt
   (`Assemble: A function returns a value.`), taps the five recall tokens in
   order, checks, asserts `Correct` + the concept note, continues, asserts
   the second prompt (`Fill the blank: loop three times.`).
3. `drill answer persists to the retention table` — polls
   `learning_retention_profiles` for the user's `lex-swe-function-def` row
   and asserts `review_count >= 1`, `review_stage >= 2`. Fixture rows and
   the auth user are removed in `afterAll`.

Harness honesty matches the automotive spec: only the embedded bundle URL
scheme is rewritten (product https guard untouched), ai-proxy is stubbed at
the boundary (the drill path makes no AI call), no key/JWT/token is printed
or persisted, and the new spec uses `Record<string, unknown>` (no new
`any`).

## Verification done here

- `npm run typecheck` — **0 errors** (covers the new spec).
- `npx eslint tests/e2e/sweDrill.demo.spec.ts` — **0 errors, 0 warnings**.
- `npm test` (full hermetic) — **168/169 files, 913/915 tests**; the new
  demo spec is correctly excluded (suite count unchanged apart from the
  Sprint A/B additions); the only failures are the 2 known
  `boundary-roots` environmental gates (unclassified `.cursor` dir; see
  below and the Sprint A report).

## Execution — BLOCKED, no result claimed

The spec was **not executed**: there is no backend to run it against.

- Local stack: `docker` daemon refuses connection
  (`permission denied ... /var/run/docker.sock`, no sudo in this sandbox),
  nothing listens on `127.0.0.1:54331` (`curl` → `000`). No `db reset`,
  no served `dist/`, no browser run possible. Playwright browsers
  (chromium-1255 et al.) are installed — the runner is ready, the stack
  is not.
- Hosted run: would need the hosted anon key (unobtainable — Vercel
  unreachable, see `2026-12-10-swe-hosted-seed-verification.md`), a hosted
  service credential for fixtures, and would create real users/rows in
  production. That is owner-gated (B10 territory) and was not attempted.

## Unblock (owner action)

On a host with the local stack up: `supabase db reset`
`npm run build` → `npm run e2e:full`. Expected: 3/3 in this file
(sign-up, drill advance, retention readback), plus the existing
coreLoop (5/5) and automotive (5/5 + banner control) specs.
