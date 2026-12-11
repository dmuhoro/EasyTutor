# Evidence — Mechatronics Sprints C–F (local, unpushed)

## Scope

- C: `UNI-IMT-*` picker/roadmap/quiz wiring (disjoint predicate, concat
  topics, real topicId, `imtDraftBadge` en/fr/sw, lazy route reuse).
- D: tier/domain metadata end-to-end (library selectors + `lib/library.ts` +
  `governedImporter.ts`, JSONB-only, `--license-confirmed`/`USER_PRIVATE`
  unchanged, backward-compatible defaults, red tests).
- E: tier-aware retrieval weighting + ADR-009 matrix with tier-tagged
  private chunks (private ⇒ local_ollama/offline, never hosted).
- F: KE-IND 4-node DAG in `learning_goals.data`, rendered in the existing
  self-directed roadmap, conditional KE-IND prefix routing in explore.

No engine change (C, F), no new table/portal (D JSONB-only; F reuses
learning_goals), no migration edits, no secrets, no device.

## C — what was run

```
npx vitest run tests/flows/universityImt.flow.test.ts \
  tests/screens/universityImtPicker.test.tsx
npx vitest run tests/screens/universityAutomotivePicker.test.tsx \
  tests/screens/universitySweQuiz.test.ts \
  tests/flows/universitySwe.flow.test.ts \
  tests/flows/universityAutomotive.flow.test.ts
```

Result: new 2 files / 4 tests pass (derived UUID lands on the mock
`quiz_sessions` row; unseeded title rejects with the curriculum error and
writes nothing; picker carries the real topicId into the roadmap route; the
picker source imports no engine or DB module). Neighbors 4 files / 6 tests
pass. `roadmap.tsx` / `quiz.tsx` needed no edit (already forward
`routeTopicId`). `imtDraftBadge` ships en/fr/sw (locale parity green).

## D — what was run

```
npx vitest run tests/flows/library.service.test.ts \
  tests/rag/documentImport.test.ts tests/rag/documentReplacement.test.ts
npx vitest run tests/screens/library.import.test.tsx tests/locales.coverage.test.ts
```

Result: 3 files / 50 tests pass — tier/domainNode land in chunk metadata
from both `importPrivateNotes` and import plans; absent keys are omitted
(byte-identical pre-D behavior); unknown keys throw before any write in
both entry points (`importDocumentPlan`, `replaceDocumentPlan`);
unlicensed plans still refuse first. Library screen + locale parity 2 files
/ 5 tests pass. UI default is the taxonomy unit itself
(`mechatronicsUnitFor(subjectId)`); overrides reset on subject change;
non-IMT subjects carry neither key.

## E — what was run

```
npx vitest run tests/flows/retrieval.tierWeighting.test.ts
npx vitest run tests/flows/ai.provenanceGate.test.ts \
  tests/flows/retrieval.scope.contract.test.ts tests/flows/quiz.grounding.test.ts
```

Result: new 9 tests pass. `weightChunksByTierAndDomain` is pure reorder
(default +0.1, clamped [0, 0.3], stacked matches, forged values never match,
no-boost passthrough); the ranker alone does not reorder (control proves
the weighting does the work); FTS integration through
`retrieveRelevantChunks` boosts the tier-tagged chunk first. ADR-009
matrix: `sensitivityForChunks` on tier-tagged private chunks ⇒ `private`;
`selectProvider` over the full 16-combination online×hosted×local matrix
never yields `hosted_proxy`; tripwire pins that the omitted (default
public) sensitivity CAN select hosted — i.e. the threading, not the
default, carries the protection. Neighbors 3 files / 15 tests pass.

## F — what was run

```
npx vitest run tests/flows/roadmap.imtDomainPath.test.ts \
  tests/screens/explore-imt-crosslink.test.tsx \
  tests/knowledge/mechatronicsCurriculum.test.ts \
  tests/screens/explore-swe-crosslink.test.ts \
  tests/flows/roadmap.persistence.test.ts tests/flows/polymath.flow.test.ts
```

Result: 6 files / 38 tests pass. `industrialistDomainPath` returns the
ordered root-to-node chain for all 4 nodes (reuses `prerequisites.ts`);
`mechatronicsUnitForTitle` resolves exact titles only. An exact unit title
saves `{tier, domainNode, domainPath}` into `learning_goals.data` from both
save sites (progress syncs preserve it); free-form topics save no keys;
fetch re-validates stored tags (forged values ⇒ undefined); explore routes
`KE-IND-*` cards to `/self-directed/roadmap` with the unit title while
SWE/other cards keep their routes; the self-directed roadmap renders the
path breadcrumb when present. Render-layer negative controls green (no
supabase/governed/table/portal wiring added).

## Full gate (final verification turn, 2026-12-10)

- `npm run build` — exit 0; 45 route chunks. `topics-*`,
  `school-details-*`, `explore-*`, `library-*`, `roadmap-*` all ship as
  separate lazy chunks. IMT taxonomy ids ride the entry chunk via
  `constants/*` exactly like SWE/automotive (parity, not a regression).
- `npm run perf:budget` — **PASS**: gzip 444,494 / 450,000 B, raw
  1,689,778 / 1,750,000 B, 45/30 route chunks.
- `npm run typecheck` — **0 errors**.
- `npm run lint` (full) — **0 errors, 152 warnings**, matching the tracked
  baseline exactly (one unused-import warning introduced mid-turn was
  removed; zero new warnings from this change).
- `npm test` — **173/174 files, 941/943 tests** (28 new tests, 5 new files,
  all green). The 1 failing file is `tests/architecture/boundary-roots.test.ts`
  (2 tests), failing only on the environmental
  `[BOUNDARY ROOT] Unclassified top-level directory: .cursor` startup
  assert — pre-existing, unrelated to this change; manual grep over all
  touched render/store files shows no forbidden imports.
- `npm run lint:cycles` — **0 errors, 6 warnings** (documented orphans).
- `node scripts/architecture/validate_boundaries.js` — **fails** on the
  pre-existing environmental `.cursor` assert (nothing in this change
  touches root classification).
- `node scripts/qa/check-ai-boundary.mjs` — **fails** on the same
  pre-existing assert.
- `npm run check:no-raw-hex` — **fails (exit 1), pre-existing**: 20 hits,
  all in `components/ProjectSubmissions.tsx` (B6, unmodified by this
  change) and vendored `public/pdf.worker.min.mjs`; zero hits in any
  touched/created file.
- `npm run check:i18n` — **PASS** (86 shipped screen files, 0 user-visible
  literals outside `t()`).
- `npm run guard:secrets` — **PASS** (666 files scanned; 2 public env
  names against the allowlist).
- DB reset / RLS matrix / device: not available on this host (unchanged).

## Not claimed

Hosted seed/quiz-write (B10, owner-gated), device proof, v1.20.4 push +
CI/Vercel binding (owner action pending), full sprint-file ceremony per
sprint (single evidence file used; STATUS + CHANGELOG updated).

## Addendum — binding + red cleanup (same day, later turn)

Superseded numbers above (`173/174`, `941/943`, and the "pre-existing
reds" list) are replaced by
`docs/evidence/2026-12-10-cde-binding-red-cleanup.md`: full suite now
**174/174 / 943/943**, all boundary/hex gates PASS with fail-closed
proof, e2e softening verified against the real best-effort contract.
This file is otherwise unchanged history.
