# Sprint 123 — Impl: SWE explorer cross-link (read-only rail entry, university-canonical)

**Status:** implemented 2026-12-08 — green, committed, NOT pushed (owner pushes).
**Implements:** spec `sprints/sprint_122_swe_explorer_crosslink.md` (backlog D1).
**Builds on:** B9 green (`sprints/sprint_121_swe_b9_impl.md`, commit `a029a85`).

## 1. Change (one concern, one file of production logic)

- `screens/explore.tsx` `renderSubject.onPress` only: single conditional —
  `item.id.startsWith('UNI-SWE-')` routes to the governed drill
  (`router.push({ pathname: '/swe/drill', params: { subjectId: item.id } })`);
  all other cards keep the existing `/study` + `subjectId` route.
- Choice recorded per spec §2.1: **`/swe/drill` (preferred)** — the drill owns
  the pack + governed reviews; NOT `/study?subjectId=`, NOT bare `{ topic }`.
- No other file routes SWE from explorer; `screens/self_directed/index.tsx`
  untouched; no taxonomy/registry edit; no new portal; no new cache key;
  render layer adds no Supabase/governed-internals imports.

## 2. Tests (new, red→green)

- `tests/screens/explore-swe-crosslink.test.tsx` (3 tests, real
  `screens/explore.tsx` mount):
  1. SWE units render unfiltered (≥1 `UNI-SWE-*`, incl. Programming
     Foundations); SWE tap → `/swe/drill` with canonical `subjectId`, never
     bare `topic`.
  2. Non-SWE card still → `/study` with `subjectId`.
  3. Negative: `screens/explore.tsx` has no Supabase/direct-DB import, no
     `governedQueries`/`governedWrites`/`taxonomyGuards` import, no
     `knowledge_explorer` reference; `lib/sweReview.ts` still pins
     `SWE_PORTAL = 'university'` with `portalType: SWE_PORTAL` reads.
- The routing assertion initially failed RED (pre-change code routed SWE to
  `/study`); GREEN after the one-conditional edit. The third test's portal
  assertion was corrected once (actual form `const SWE_PORTAL: PortalType =
  'university'`), not a product finding.

## 3. Gates (observed this session)

- `npm run typecheck` — 0 errors.
- `npm run lint` — 0 errors (152 warnings pre-existing; touched files
  warning-clean per isolated `eslint` run).
- `node scripts/architecture/validate_boundaries.js` — 0 violations.
- Touched + neighbours: `explore-swe-crosslink` 3/3, `swe-drill` 3/3,
  `universitySweQuiz` 1/1 (7/7 total).
- Evidence: `docs/evidence/2026-12-08-swe-explorer.md`.

## 4. Out of scope / fail-closed (per spec §5)

No taxonomy, migration, pack, SRS, drill-logic, or offline-cache change; B9
Option-B pins stand. Offline + no cache → honest empty/offline state (drill
owns that path, untouched). Learner progress never silently dropped.
