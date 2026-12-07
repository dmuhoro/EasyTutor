# Evidence — Easytutor gate 2026-12-07 (user-host observed)

**Context:** agent shell is broken (`bubblewrap` setup failure), so the agent
could not run commands. The owner ran the six-command gate on the host and
pasted the output. This file records only what that output shows.

## Observed results

- `npm run typecheck` → `tsc --noEmit`, **0 errors**.
- `npm run lint` → `npx eslint .`, **0 errors / 152 warnings**.
  All warnings are `@typescript-eslint/no-explicit-any` (warn-only rule from
  Sprint 108). No error-level rule fired.
- `npm test` → `vitest run`, **151 files / 818 tests, all passing**.
- `node scripts/architecture/validate_boundaries.js` → **0 violations**
  (observed twice: standalone and inside QA).
- `node scripts/qa/qa_runner.js` → **All systems verified. Ready for release.**
  (TypeScript, Architecture, Governance, Flow Tests all SUCCESS.)
- `npm run build` → `expo export --platform web` succeeded, `dist/` exported
  (46 web bundles listed, PWA injection done).

## Notes

- Test count 151/818 matches Sprint 107 Layers 1–5.
- Lint warnings (152) replace the older STATUS `0/0` line: Sprint 108 made
  `no-explicit-any` warn-not-error because the backlog still has `any` sites.
  New code must add zero new warnings.
- Full pasted log is not stored here; only the counts above are claimed.
- Remaining gates from the Sprint 107 evidence template (`perf:budget`,
  secret guards, i18n, imports, ai-boundary, cycles, readiness, pwa audit)
  were not in the pasted output and are not claimed here.

## Tree mismatch warning

The pasted run shows 151/818 (Sprint 107). The current tree top entry claims
153/821 (Sprint 110). Re-run the six commands on current HEAD before pushing;
do not push a stale green.

## Blockers unchanged

- Hosted migrations `20261206`/`20261207` need explicit consent.
- Hosted quiz-write proof needs creds; device offline; Groq origin pending.
