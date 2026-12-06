# Evidence — Sprint 108 governance upgrades + template kit

**Date:** 2026-12-06 · **Spec:** `sprints/sprint_108_governance_upgrades_and_template.md`

## Changes (all additive, no product behavior touched)

1. `CONSTITUTION.md` — new `Precedence` section: newer record wins, superseded
   ADRs keep text + point at replacement, silence is never precedence.
2. `AGENTS.md` — three edits: canonical governed entry is the
   `lib/governedIntelligence.ts` facade (internals off-limits to
   render/store layers); suite count no longer hardcoded (points at
   `STATUS.md`); precedence pointer in deterministic invariants.
3. `eslint.config.mjs` — `@typescript-eslint/no-explicit-any: warn` for
   `**/*.{ts,tsx}` with a comment recording why warn-not-error (tracked
   backlog) and the new-code rule (zero new warnings).
4. `scripts/architecture/validate_boundaries.js` — new `GOVERNED_FACADE_DIRS`
   rule: `app`/`components`/`screens`/`hooks`/`store` files importing
   `governedQueries`/`governedWrites`/`taxonomyGuards` fail with the facade
   message. `portalFilters` deliberately excluded (pure normalizer;
   `components/PortalHeader.tsx:10` imports it legitimately).
5. `docs/template/` — five-file starter kit: `README.md`, `CONSTITUTION`,
   `AGENTS`, `STATUS`, `ADR-001` templates + `PORTING.md` upgrade guide.

## Additivity checks (by inspection — shell unavailable)

- Governed-internal importers today: `lib/` engines (allowed layer),
  `src/infrastructure/database/` internals (allowed), `tests/` (not scanned
  by this validator), `scripts/` (not scanned). One `rg` over
  `app| screens|components|hooks|store|services` for the three modules
  returned a single `portalFilters` hit — outside the new rule. The new
  rule therefore cannot fire on the current tree.
- `npx eslint .` has no `--max-warnings`, so a warn-only rule cannot fail
  the lint gate. No `error`-level rule was added or changed.
- `docs/` is in `EXCLUDED_DIRS` (`sourceRoots.js`), so `docs/template/`
  cannot trip `assertClassified()`.

## Not claimed

No gate was executed in this session: the sandbox shell failed before any
command started (`bubblewrap` setup failure), so `typecheck`/`lint`/`vitest`/
boundary/QA/export results are NOT reported here. First full gate run is
left to the next session with a working shell; the spec records this
explicitly (§6).
