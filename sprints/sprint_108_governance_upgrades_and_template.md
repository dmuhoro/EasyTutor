# Sprint 108 — Governance upgrades + reusable repo template

**Date:** 2026-12-06
**Status:** SPEC + IMPLEMENTED (local shell unavailable for gate runs — see §6)
**Spec-of-record for:** Constitution precedence rule, canonical governed-DB
entry, `no-explicit-any` warn gate, `docs/template/` starter kit.

## 1. Problem

Four execution rules lived as discipline, not machinery:

1. Two governed-DB spellings (`lib/governedIntelligence.ts` facade vs direct
   `src/infrastructure/database/*` imports) with no documented canonical path
   for feature code.
2. "No `any` in new code" with no lint rule — `eslint.config.mjs` did not
   mention `no-explicit-any`, so the ban relied on review memory.
3. ADR conflicts resolved by inline "superseded" notes with no precedence rule
   (ADR-002 vs ADR-010 worked only because someone remembered to write it).
4. `AGENTS.md` hardcoded a suite count (138 files / 759 tests) that drifted
   from `STATUS.md` (143 files / 784 tests).

## 2. Decision

- **Canonical entry:** feature/lib code enters through
  `lib/governedIntelligence.ts` (`governedQuery`/`governedWrite`). Only that
  facade and `src/infrastructure/database/` internals may import
  `governedQueries`/`governedWrites`/`taxonomyGuards`. Render/store layers
  (`app/`, `screens/`, `components/`, `hooks/`, `store/`) must never import
  the internals directly. Enforced by a new `validate_boundaries.js` rule
  (additive — the current tree already complies).
- **`any` gate:** `@typescript-eslint/no-explicit-any` set to `warn` for
  `**/*.{ts,tsx}`. `warn`, not `error`, because the tracked backlog still has
  `any` sites and the lint gate (`npx eslint .`, no `--max-warnings`) must
  stay green. New code must introduce zero new warnings.
- **ADR precedence (Constitution):** the newer ADR wins; the older one must
  carry a superseded header pointing at it. Added as a `Precedence` section.
- **Counts:** `AGENTS.md` no longer hardcodes the suite count; it points at
  `STATUS.md` as the single source of truth.
- **Template:** `docs/template/` starter kit so new projects (and upgrades of
  existing ones: ShrinkMedia, TraderOS, Brianna's OS, Kay's Wellness Centre)
  bootstrap governance without copying EasyTutor wholesale.

## 3. Boundaries (real paths)

- `src/infrastructure/portalContext.ts` — active portal context.
- `lib/governedIntelligence.ts:25` — canonical facade.
- `src/infrastructure/database/governedQueries.ts`,
  `governedWrites.ts`, `taxonomyGuards.ts` — internals.
- `scripts/architecture/validate_boundaries.js` — new rule.
- `eslint.config.mjs` — new warn rule.
- `CONSTITUTION.md` — Precedence section; `AGENTS.md` — pointers.

## 4. Acceptance

- New render/store file importing governed internals directly → boundary
  validator exits 1 with the facade message.
- `npx eslint .` exits 0 on the current tree (warn-only rule).
- `docs/template/` renders a new repo's CONSTITUTION/AGENTS/STATUS/ADR-001
  plus porting checklist without referencing EasyTutor product code.

## 5. What this sprint does NOT do

- No product behavior change; no portal, AI-routing, or sync logic touched.
- No `any` backlog cleanup (tracked gap, separate sprint).
- No migration of the four `lib/` engines that import governed internals
  directly — they are inside the allowed layer.

## 6. Verification status

The sandbox shell was unavailable in this session (`bubblewrap` failure), so
`typecheck`/`lint`/`tests`/boundary gates could not be executed here. All
edits are additive and were verified by re-reading each edited region;
first gate run is explicitly left to the next session with a working shell.
No green claim is made beyond that.
