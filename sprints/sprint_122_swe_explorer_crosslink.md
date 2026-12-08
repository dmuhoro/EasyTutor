# Sprint 122 — Spec: SWE explorer cross-link (read-only rail entry, university-canonical)

**Status:** spec only 2026-12-08 — DO NOT IMPLEMENT in this sprint.
**Builds on:** research (prior result 1: cross-link verdict PARTIAL) + B9 result
(prior result 2: `sprints/sprint_121_swe_b9_impl.md`, complete/green —
`tests/runtime/offline-cache-wiring.test.ts` 8/8,
`tests/screens/study-offline-cache.test.tsx` 4/4, commit `a029a85d8e1b1f7ff261fa2155fe09067a0a3519`).
B9 gate met → cross-link spec may proceed. No production logic changed here.

**Requirement (backlog D1):** SWE stays canonically `UNI-SWE-*` under the
`university` portal; cross-link it into the `knowledge_explorer` free-form rail
(explore library). No new portal, no `knowledge_explorer` SWE taxonomy node,
no direct Supabase call from UI (Constitution Articles I/III, ADR-006).

## 1. Current wiring (do not re-register)

- Registry: `src/knowledge/taxonomies/swe.ts` (`SWE_SCHOOL`, `UNI-SWE-*` ×12,
  `sweTopicId`) mounted at `taxonomies/index.ts:251` + `curriculum.ts:59`;
  `TAXONOMIES.knowledge_explorer.domains` holds only `KE-TECH/BUSINESS/CREATIVE`
  — intentionally no SWE node (D1). No registry edit in this sprint.
- Subjects adapter: `constants/subjects.ts:63-74` (12 `UNI-SWE-*`,
  `level: 'university'`) + `constants/topics.ts:175-210` mirrored titles;
  `lib/subjects.ts` derives `SUBJECTS` unfiltered → `screens/explore.tsx`
  already lists SWE units via search/`FlatList` (`renderSubject`,
  `keyExtractor: item.id`).
- Drill + reviews (university-only, untouched): `app/swe/drill.tsx` →
  `screens/swe/SweDrillScreen.tsx` (reads `src/domain/swe/runtime.ts` pack +
  `lib/sweReview.ts` `loadSweDailyState`/`submitSweReview`); reviews use
  `SWE_PORTAL='university'` via `Database.governedQuery`/`governedWrite` with
  `portalFromMode` (`lib/sweReview.ts:213,228,266,301,314,334-339`).
- Free-form handoff (generic, untouched): `screens/explore.tsx:87-102`
  "Ask AI Tutor" rail pushes `/study` with `{ topic }` or bare; `screens/tabs/study.tsx:87-90,123-136`
  treats it as `isFreeFormTopic` header. `screens/self_directed/index.tsx`
  stays `sd-automotive` German/CS only — no SWE ingest path added here.

## 2. Exact wiring to specify (implementing sprint binds to this)

1. **Explorer card routing (single conditional, `screens/explore.tsx`
   `renderSubject.onPress` only):** if `item.id.startsWith('UNI-SWE-')`,
   route to the governed SWE content — `router.push({ pathname: '/swe/drill',
   params: { subjectId: item.id } })` (preferred: drill owns the pack +
   governed reviews); fallback alternative the implementer must pick ONE of
   and record: `/study` with `{ subjectId: item.id }` (NOT bare `{ topic }`
   free-form — must carry the canonical id so grounding resolves
   `taxonomy_scope = UNI-SWE-*`). No other file routes SWE from explorer.
2. **Self-directed screen: no change.** `screens/self_directed/index.tsx`
   keeps `AUTOMOTIVE_SUBJECT_ID='sd-automotive'`, `portalType:
   'knowledge_explorer'` ingest, `curriculumScope: undefined`. SWE never
   ingests through this screen; any future SWE self-directed import is a
   separate spec.
3. **Governed reads only:** card selection and drill/review reads go through
   the `lib/governedIntelligence.ts` facade (`governedQuery`/`governedWrite`
   with resolved portal via `portalFromMode`) or `src/infrastructure/database/`
   internals (`Database.governedQuery/governedWrite`). Render/store layers
   never import `governedQueries`/`governedWrites`/`taxonomyGuards` and never
   call Supabase directly — enforced by `scripts/architecture/validate_boundaries.js`
   (must stay 0 violations).

## 3. What stays university-only (must NOT leak to explorer portal)

- `SWE_SCHOOL` / `UNI-SWE-*` subject + topic rows, `taxonomy_scope`,
  `SWE_SUBJECT_PREFIX`, skillGraph skills/edges, `swe-*-starter.json` pack.
- `app/swe/drill.tsx` + `SweDrillScreen.tsx` content and `lib/sweReview.ts`
  SRS (`learning_retention_profiles`, `swe_review_*` keys) with
  `SWE_PORTAL='university'`.
- Offline key ownership pinned by Sprint 121: `cache_res_*/cache_topics_*` =
  screens, `offline_*` = engines, `cognitive_state:*/execution_record:*` =
  unwired backstop. Cross-link adds no cache key.

## 4. Tests (implementing sprint must add, red→green)

1. `tests/screens/explore-swe-crosslink.test.tsx` (NEW, real
   `screens/explore.tsx` mount): SWE units render in the unfiltered list
   (assert ≥1 `UNI-SWE-*` card, e.g. Programming Foundations); tapping a SWE
   card routes to `/swe/drill` (or the recorded `/study?subjectId=` choice)
   with the canonical `UNI-SWE-*` id — never bare free-form `topic`.
2. Governed-content proof: selection-driven content load asserts reads via the
   governed layer (mock `Database.governedQuery` / `governedQuery` spy:
   called with `portalType: 'university'`); drill smoke asserts existing
   `swe-drill`/`universitySweQuiz` path unchanged.
3. Negative / boundary: repo-wide scan asserts no new direct Supabase import
   in `screens/explore.tsx` (or any render layer) and no
   `knowledge_explorer`-scoped SWE write; boundary validator 0 violations.
   Scope: `npm run typecheck` 0, `npm run lint` 0, validator 0, new suite
   green, neighbours (`swe-drill`, `universitySweQuiz`) green.

## 5. Out of scope / fail-closed notes

- No taxonomy, migration, pack, SRS, drill-logic, or offline-cache change.
  B9 Option-B pins (Sprint 121 §2a/§2b) stand.
- Offline + no cache: SWE card tap offline → honest empty/offline state, no
  fabrication (Article I); learner progress never silently dropped (Article II).
- Docs on implementation: sprint entry + `docs/evidence/`, `STATUS.md` +
  `CHANGELOG.md` (Article VI); one layer only (Article VII).
