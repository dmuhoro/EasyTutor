# Sprint 106 — Automotive Engineering curriculum path (University portal)

**Date:** 2026-12-05
**Status:** SPEC — awaiting go on Layer 1. No product behaviour changed yet.

## Goal

Give the learner's local **Automotive Engineering** materials a real, navigable
home in the product and make quiz results actually persist against it — without
uploading, committing, or serving any copyrighted/personal material.

This sprint is **structure + writes** first (Layers 1–3), then **local private
ingestion + provenance-gated AI** (Layers 4–5). Each layer is one concern, one
commit, green before the next starts.

## Decisions (recorded, owner: Daniel)

1. **Portal placement: University portal.** Automotive is modelled as a school
   inside the existing `university` portal. This reuses the current
   `high_school | university | knowledge_explorer` invariant, the existing quiz
   and progress write paths, and the `subjects.level` CHECK which already allows
   `university`. **No new `tvet` portal, no fourth portal, no new ADR.**
2. **Content rights: private library only.** Source PDFs/DOCX are extracted and
   stored only in the learner's own RLS-scoped library
   (`documents`/`document_chunks`, `USER_PRIVATE`). They are **never** committed
   to the repo, never shared, never served to other users.
3. **AI: provenance-gated hybrid.** Local (`qwen3:4b` + `nomic-embed-text`) for
   anything derived from the private library; hosted Groq only for generic
   content with no quoted material. The gate is enforced on **content
   provenance**, not on caller intent — see Layer 5. Chosen over "hybrid by
   action" because action-keying can leak private text the day a new caller
   forgets to route locally; provenance-keying makes a private chunk
   structurally unable to reach the hosted rail.

## What is actually true today (real boundaries, not assumptions)

- **Ingestion is paste-text only.** `lib/library.ts:61` `importPrivateNotes`
  requires a `text: string`; there is no PDF/DOCX picker or extractor in the app.
  `chunkText` + `storeChunks` (`lib/knowledge.ts`) write `documents` /
  `document_chunks`, forced `USER_PRIVATE` and per-user scoped
  (`lib/knowledge.ts:114`).
- **The Automotive pack is a stub.** `lib/curriculum/packs/kenya-tvet-automotive.json`
  has 1 subject, **0 topics**, `source_status: DRAFT`; it is imported by
  `lib/curriculum/runtime.ts` but **no screen consumes it** (`subjectsForCountry`
  / `topicsForCountry` have no UI caller).
- **The University UI is a hardcoded spine.** `src/knowledge/taxonomies/curriculum.ts`
  holds one school / one course; `screens/university/index.tsx:23` and
  `screens/university/school-details.tsx:19` render only that constant.
- **Canonical data tables are empty; legacy holds the rows.** Hosted:
  `subjects` = 0, `topics` = 0, `legacy_subjects` = 8, `legacy_topics` = 13.
- **FKs still point at legacy.** `pg_constraint` evidence:
  `quiz_sessions_subject_id_fkey → legacy_subjects`,
  `quiz_sessions_topic_id_fkey → legacy_topics`,
  `user_progress_topic_id_fkey → legacy_topics`,
  `user_progress_subject_id_fkey → legacy_subjects`,
  `profiles_preferred_subject_id_fkey → legacy_subjects`.
- **Quiz writes are structurally broken, not just unseeded.**
  - `screens/university/[course]/roadmap.tsx:125` pushes
    `{ course, topic }` **without a `topicId`**.
  - `screens/university/[course]/quiz.tsx:39` calls
    `addQuizScore(..., topic, course)` → `subjectId = course`, `topicId = undefined`.
  - `store/progressStore.ts:301` → `resolveTopicIdOrThrow(topicId || topic, subjectId)`.
  - `lib/resolveTopicId.ts:42-48` looks up `topics WHERE subject_id = ? AND title ILIKE ?`.
  So resolution only succeeds if a `topics` row exists with
  `subject_id = <course id>` and `title = <course title>`. Today it does not.
- **Quiz generation is ungrounded.** `lib/aiQuiz.ts:105` prompts on the topic
  title only; the retrieval stack (`lib/retrieval.ts:72`, vector + FTS) is not
  used, so the model would invent questions instead of using the materials.
- **Provider selection has no content awareness.** `lib/ai/providerSelection.ts:40`
  `selectProvider()` precedence is `hosted_proxy → local_ollama → offline`; it
  does not know whether the payload contains private material.

## Real structure of the local corpus (index only, no prose)

`/home/daniel-muhoro/Documents/Auto Engineering` — 4 Basic + 12 Core unit
folders, ~230 MB, 52 PDF / 29 DOCX. Unit titles (used as curriculum structure):

- **Basic units:** Communication skills · Digital literacy · Entrepreneurship
  skills · Work ethics and practices
- **Core units:** Automotive engineering science principles · Engine ·
  Engineering Drawing · Engineering mathematics · Vehicle basic maintenance ·
  Vehicle Braking system · Vehicle Electrical Systems · Vehicle Fuel System ·
  Vehicle Steering systems · Vehicle Suspension system · Vehicle Transmission
  systems · Workshop Technology

Module titles below are taken from **filenames in each folder** (factual index
terms, not textbook text). They are our `topics`; the unit is our `subject`.

## Target data model

```
university portal
└─ School of Automotive Engineering        (CANONICAL_CURRICULUM.UNIVERSITY.schools)
   ├─ department "Core Units"              (school.departments)
   │   └─ program "Engine"                 (department.programs)
   │       └─ course / subject "Engine"    (subjects row, level='university')
   │            └─ topic "Cooling system"  (topics row, subject_id → subjects.id)
   └─ department "Basic Units"
       └─ program "Communication skills"
            └─ course / subject "Communication skills"
                 └─ topic "Oral communication"
```

- `subjects.id` = stable slug `uni-auto-<unit>` (TEXT), `level='university'`.
- `topics.id` = UUID (schema default), `subject_id = uni-auto-<unit>`,
  `title` = module title from filenames, `sort_order` = ordinal.
- The learner's private extracted text lives in `documents`/`document_chunks`
  keyed to the subject/topic — **structure and private text are separate**.

## Layers

### Layer 1 — Curriculum structure only (committed, no copyrighted text)
- Extend `CANONICAL_CURRICULUM.UNIVERSITY.schools` with the School of Automotive
  Engineering (2 departments, 16 programs, 16 courses), typed and data-only.
- Add the unit→module map as committed data (filenames-derived titles only).
- `source_status: DRAFT` until Daniel reviews the taxonomy.
- **No prose/scans/text from any PDF/DOCX enters the repo.**
- Seed the same structure into canonical `subjects`/`topics` via an additive,
  idempotent migration (structure rows only).
- Proof: university list shows the school; school-details lists departments,
  programs, courses; a `SELECT` shows 16 subjects + N topics.

### Layer 2 — FK repoint (additive, idempotent, transactional)
- New migration repoints `quiz_sessions` / `user_progress` `subject_id` and
  `topic_id` FKs from `legacy_*` to canonical `subjects`/`topics`
  (`profiles.preferred_subject_id` handled explicitly or left on legacy with a
  documented reason — **decided only after** checking for existing references).
- Must be safe with zero rows today and non-zero later; backfill/`NOT VALID`
  strategy chosen to never fail closed-open.
- Applied to production **only with explicit consent** (`supabase db push --linked --yes`),
  versioned distinctly from `20261205`.

### Layer 3 — Quiz writes persist (real boundary)
- Carry a real `topicId` through roadmap → quiz → `addQuizScore` instead of
  relying on title→id resolution against the course slug.
- Keep `resolveTopicIdOrThrow` as the guard; it must still refuse an
  unresolvable write (no silent drop, no fake row).
- Proof: hosted signed-in quiz completes and writes exactly one
  `quiz_sessions` row (+ `user_progress`) for the chosen topic; read back 200.

### Layer 4 — Local private ingestion of the corpus
- Add local PDF/DOCX extraction (new, minimal dependency), chunk, embed with
  `nomic-embed-text`, store via the governed path as `USER_PRIVATE`.
- Files never leave the machine; nothing is committed. Re-import is idempotent
  (deterministic chunk ids).
- Proof: N chunks written for a chosen unit; retrieval returns that unit's own
  text; a second import does not duplicate.

### Layer 5 — Provenance-gated AI
- Add `contentSensitivity: 'private' | 'generic'` to
  `ProviderSelectionContext`; `selectProvider()` returns `local_ollama` (never
  `hosted_proxy`) when `private`, regardless of `hostedReady`.
- Ground `lib/aiQuiz.ts` in `lib/retrieval.ts` chunks so questions come from the
  learner's own material; citation via `buildCitation`.
- Proof: private-context call never selects `hosted_proxy` (unit test);
  generated quiz cites the retrieved unit; generic roadmap may still use hosted.

## Rights / confidentiality guardrail

Copyrighted textbooks (e.g. `A textbook of Automobile engineering by R K Rajput.pdf`,
`The Car Hacker's Handbook`) and any `Confidential docs` are **not** committed,
**not** uploaded, **not** served to other users. Only derived structure (unit
and module titles) and the learner's own private, RLS-scoped chunks exist.
A licensing review is required before any material is ever shared.

## Verification (per layer, before push)

Typecheck 0 · lint 0/0 · full vitest · boundary validator 0 · QA runner all
systems · web export · entry budget PASS · secret guards. Hosted proof recorded
in `docs/evidence/` with real rows/HTTP status, never a claim.

## Open decisions (need Daniel before the named layer)

1. **Unit↔topic UI (Layer 3):** the current university route treats
   `course` as the subject and `course.title` as the topic. Do we (a) add a topic
   picker so a unit expands to its modules, or (b) route per-module directly
   from the course row? Recommended: (a) — it matches the real 16-unit × N-module
   corpus and keeps `subjectId`/`topicId` distinct.
2. **`profiles.preferred_subject_id` (Layer 2):** repoint to canonical, or leave
   on legacy with a documented reason if nothing writes it. To confirm from code.
3. **Groq reality (Layer 5):** still blocked by allowed origin / deployment; the
   hybrid degrades to local-only until that is resolved.
