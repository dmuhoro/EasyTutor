# Sprint 113 — SWE B2 Taxonomy Seed (SPEC ONLY, no implementation)

## 1. Goal

Add the learner's Software Engineering (SWE) corpus as a Layer-1
structure-only taxonomy + idempotent seed, mirroring the proven
automotive Layer-1 pattern (Sprints 106/107), so B3 (edges) and B5
(picker → roadmap → quiz with a real canonical `topicId`) have a real
spine to build on.

B2 acceptance (per `docs/programmes/easytutor-recovery-backlog.md` +
Sprints 106/107): TAXONOMIES entry + idempotent seed migration +
`<school>TopicId`-style lockstep tests. This sprint is SPEC + file plan
only; implementation happens in the next sprint.

## 2. Subject list (12 subjects, structure-only titles)

Source: prior B2 research child (inspected bodies of
`src/knowledge/taxonomies/automotive.ts`, `curriculum.ts`, `index.ts`,
`supabase/migrations/20261206_automotive_curriculum_seed.sql`,
`tests/knowledge/automotiveCurriculum.test.ts`, Sprints 106/107,
`lib/stableId.ts`, `lib/governedIntelligence.ts`).

All ids use the `UNI-SWE-*` prefix so `validateCanonicalID(id,
'university')` classifies them as university. School node:
`UNI-SWE`, title `School of Software Engineering`. `source_status`
DRAFT (see §3).

| # | Subject id | Title |
|---|-----------|-------|
| 1 | UNI-SWE-PROGRAMMING | Programming Foundations |
| 2 | UNI-SWE-DSA | Data Structures and Algorithms |
| 3 | UNI-SWE-DATABASES | Databases |
| 4 | UNI-SWE-NETWORKS-DISTRIBUTED | Networks and Distributed Systems |
| 5 | UNI-SWE-WEB | Web Development |
| 6 | UNI-SWE-API-WEB3 | APIs and Web3 |
| 7 | UNI-SWE-SE-PRACTICE | Software Engineering Practice |
| 8 | UNI-SWE-AI-ML-LLM | AI, Machine Learning and LLM Systems |
| 9 | UNI-SWE-PROMPT-RAG | Prompt Engineering and RAG |
| 10 | UNI-SWE-CLOUD-GIT | Cloud and Git Workflows |
| 11 | UNI-SWE-SECURITY | Security |
| 12 | UNI-SWE-PROJECTS-INTERVIEW | Projects and Interview Preparation |

Module/topic titles per subject: TBD from the owner folder filenames at
implementation time (same derivation rule as automotive Layer-1: folder
filenames, normalised; non-empty, unique per subject). The unresolved
gap carried from research: owner folder filenames for SWE modules were
not directly inspected — subjects above are fixed, module lists are
filled in by the implementer from the owner index and then locked by
the seed-drift test.

## 3. Decisions (binding on implementation)

1. **DRAFT, structure-only, private-only.** `SWE_SOURCE_STATUS = 'DRAFT'`
   until a named human reviews the taxonomy. The UI surfaces that
   status; it is never presented as an official award. Only factual
   index terms (subject/module titles) are stored — no textbook prose,
   scans, or copyrighted text — same rights guardrail as the
   `automotive.ts` header.
2. **University portal, no new portal.** SWE is `UNI-SWE-*` under the
   existing `university` portal (D1 decision). Portal-mapped routing
   stays `high_school` / `university` / `knowledge_explorer`.
3. **Single source module, dual-registry append.** New module
   `src/knowledge/taxonomies/swe.ts` exports `SWE_SCHOOL` (and
   `SWE_UNITS`, `SWE_SCHOOL_ID`, `SWE_SOURCE_STATUS`, `sweTopicId`,
   `sweTopics`, `sweModulesFor`, `sweUnitFor`); both registries append
   that one object — never a forked copy.
4. **Deterministic stable-UUID topic ids.** `sweTopicId(subjectId,
   moduleTitle) = stableHashId(subjectId + '|' + moduleTitle)` via
   `lib/stableId.ts` (RFC-4122 v4 shape), embedded in the seed
   migration so the app can carry a real `topicId` offline and still
   satisfy the canonical `topics` FK. `sweTopics()` returns
   `{id, title, subject_id, sort_order = index+1}`; empty for
   non-SWE ids. `sweModulesFor` / `sweUnitFor` same guard.
5. **Governance boundary.** Feature code enters through the
   `lib/governedIntelligence.ts` facade (`governedQuery` /
   `governedWrite`) with a resolved portal; no direct Supabase calls
   from UI/render/store layers; no `fs`/`path` in runtime code.

## 4. Real boundaries (what the implementer touches and nothing else)

- UI render path: `src/knowledge/taxonomies/curriculum.ts` →
  `CANONICAL_CURRICULUM.UNIVERSITY.schools` appends `SWE_SCHOOL`.
- Validator path: `src/knowledge/taxonomies/index.ts` →
  `TAXONOMIES.university.schools` appends `SWE_SCHOOL`
  (seen by `validateCanonicalID`).
- Library parity: `constants/subjects.ts` (`SUBJECTS`: one row per
  `SWE_UNITS` entry, `id` = subject id, `name` = title) and
  `constants/topics.ts` (`TOPICS`: one row per module with the derived
  `sweTopicId`, `subject_id`, `sort_order`) — required by the parity
  test (cf. `automotiveCurriculum.test.ts` §11).
- DB seed: new migration file only (see §5); transactional
  `BEGIN;`/`COMMIT;`, `CREATE UNIQUE INDEX IF NOT EXISTS
  topics_subject_title_uidx`, subjects `ON CONFLICT (id) DO UPDATE`,
  topics `ON CONFLICT (id) DO UPDATE`, `form_level`/`source_status`
  DRAFT, `kicd_ref`/`level` mirroring the automotive seed
  (`level university`).
- Explicitly OUT of scope: B3 edges (`prerequisites.ts`), B5
  picker/roadmap/quiz wiring, any portal or facade change.

## 5. Exact file plan for implementation (next sprint)

1. **NEW** `src/knowledge/taxonomies/swe.ts` — mirror of
   `src/knowledge/taxonomies/automotive.ts` (255 lines): header comment
   (Sprint 113, structure-only, DRAFT), `SweUnit` / `SweTopic` /
   `SweCourseNode` / `SweProgramNode` / `SweDepartmentNode` types,
   `SWE_SOURCE_STATUS`, `SWE_SCHOOL_ID = 'UNI-SWE'`,
   `SWE_SCHOOL_TITLE = 'School of Software Engineering'`,
   `SWE_UNITS` (12 entries from §2 table + owner-derived `modules`),
   `sweTopicId` / `sweTopics` / `sweModulesFor` / `sweUnitFor`,
   `SWE_SCHOOL` node with departments grouping the units.
2. **EDIT** `src/knowledge/taxonomies/curriculum.ts` — import
   `SWE_SCHOOL` from `./swe`; append to
   `CANONICAL_CURRICULUM.UNIVERSITY.schools` after `AUTOMOTIVE_SCHOOL`
   with a `// Sprint 113:` comment.
3. **EDIT** `src/knowledge/taxonomies/index.ts` — import `SWE_SCHOOL`
   (same source module); append to
   `TAXONOMIES.university.schools` (validator path).
4. **EDIT** `constants/subjects.ts` — append 12 SWE subject rows
   (`id`/`name` parity with `SWE_UNITS`).
5. **EDIT** `constants/topics.ts` — append one row per SWE module
   (`id = sweTopicId(...)`, `subject_id`, `title`, `sort_order`).
6. **NEW** `supabase/migrations/20261208_swe_curriculum_seed.sql` —
   next free timestamp after `20261207_automotive_fk_repoint.sql`
   (verified `ls supabase/migrations`: max is `20261207_*`; `run-all.sql`
   unaffected). Mirror `20261206_automotive_curriculum_seed.sql`
   (97 lines: `BEGIN;`, unique index, 12-subject INSERT with
   `ON CONFLICT (id) DO UPDATE`, per-module topic INSERTs with embedded
   stable-UUID ids, `COMMIT;`).
7. **NEW** `tests/knowledge/sweCurriculum.test.ts` — lockstep mirror of
   `tests/knowledge/automotiveCurriculum.test.ts` (121 lines, 11 tests):
   UI-registry presence, validator presence, unit count (12), unique
   ids/modules, DRAFT status, module lookup + non-SWE refusal,
   university classification, UUID determinism/uniqueness/sort_order,
   seed-drift (every subject id, module title, derived topic id embedded
   in `20261208` SQL), transactional/idempotent markers,
   constants parity.

## 6. Acceptance (implementation sprint must show all green)

- [ ] `swe.ts` single source; both registries resolve `UNI-SWE` and
  every `UNI-SWE-*` id validates `university=true`,
  `high_school=false`.
- [ ] `sweTopicId` output matches RFC-4122 v4 regex, deterministic,
  collision-free across the school; `sweTopics(nonSweId) = []`.
- [ ] Seed-drift test passes: every subject id, module title, and
  derived topic id is embedded verbatim in `20261208` SQL.
- [ ] Migration is transactional (`BEGIN;`/`COMMIT;`) and idempotent
  (`ON CONFLICT (id) DO UPDATE` + `topics_subject_title_uidx`).
- [ ] Library parity test passes (`SUBJECTS`/`TOPICS` identical
  ids/titles/order).
- [ ] Full green gate: `npm run typecheck` (0), `npm run lint` (0),
  `npm test`, `node scripts/architecture/validate_boundaries.js` (0),
  `node scripts/qa/qa_runner.js`, `npm run build`; `STATUS.md` +
  `CHANGELOG.md` + sprint entry + `docs/evidence/` updated.
