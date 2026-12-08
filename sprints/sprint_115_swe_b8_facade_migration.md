# Sprint 115 — SWE B8: legacy `.from()` → facade migration (SPEC, no code)

Source research: prior result 1 (B8 + B4 evidence; all bodies read).
B8 backlog ref: `docs/programmes/easytutor-recovery-backlog.md:20,33,46`
(backlog counts "3 call sites" = 3 files; body inspection finds **6 `.from()` statements**).

Scope: spec only. Do NOT implement. Implementer migrates exactly the sites below.

## Invariants (non-negotiable)

- All feature DB access enters through `lib/governedIntelligence.ts`
  (`governedQuery` / `governedWrite`) with resolved portal
  `portalFromMode(getActiveLearningMode() ?? 'high_school')` — never a magic
  string, never a direct Supabase call from UI (Constitution Art III, ADR-006).
- Portal map: `high_school` / `university` / `knowledge_explorer` only.
- All three target tables are portal-scoped per
  `src/infrastructure/database/tableGovernance.ts:35-38`
  (`user_progress`, `quiz_sessions`, `cached_roadmaps` →
  `{ ownerColumn: 'user_id', portalScoped: true }`), so the facade stamps and
  filters `portal_type` + `user_id` automatically.
- Fail closed (Art I): read/write failures surface as explicit error/empty/
  throw — never silent drops, never fabricated rows. `Database` throws
  `BackendUnavailableError` when no client; governed layer throws
  `[GOVERNANCE ERROR]` on unknown table / missing owner mapping.
- `lib/` engines may import the facade only — never
  `src/infrastructure/database/governedQueries|governedWrites|taxonomyGuards`
  directly (validator `GOVERNED_FACADE_DIRS` covers app/components/screens/
  hooks/store; keep `lib/` on the facade too).

## Per-call-site migration plan (6 sites, 3 files)

### File 1 — `lib/progress.ts` (3 sites, `recordProgress`)

| # | Old call | Facade call | Portal / fail-closed notes |
|---|----------|-------------|----------------------------|
| 1.1 | L21 `getSupabaseClient()` + L24-29 `.from('user_progress').select('*').eq('user_id',userId).eq('topic_id',topicId).maybeSingle()` | `governedQuery('user_progress','*',userId)` + downstream `.eq('topic_id',topicId).maybeSingle()` on the returned portal-scoped builder | Portal: facade `activePortal()` stamps `portal_type`; owner filter applied by governed layer. Keep: `if (error) { logSupabaseError(...); return; }` — no write attempted when the read fails. |
| 1.2 | L39 `.from('user_progress').insert({...})` | `governedWrite('user_progress', userId, { user_id, topic_id, subject_id, attempts:1, correct_answers, mastery_level, last_activity }, 'insert')` | Portal stamped by facade; owner stamped by `stampPayload`. Keep `logSupabaseError` on failure + early `return`. Do not invent a row on write failure. |
| 1.3 | L72-80 `.from('user_progress').update({...}).eq('id', data.id)` | `governedWrite('user_progress', userId, {...updateBody, id: data.id }, 'update', { id: data.id })` — single-row object only (governed `update` throws on arrays / empty bodies) | Facade adds `eq('user_id',userId).eq('portal_type',portal)` on top of the `id` match, so a cross-portal `id` can no longer update. Keep `logSupabaseError` on throw. Implementer: confirm `update` + `matchFields` shape against `governedWrites.ts:80-101` before coding; if the row-identity threading does not fit, use read-then-upsert and say so in the sprint note instead of widening the facade. |

Remove the now-unused `getSupabaseClient` import (keep `logSupabaseError`).

### File 2 — `lib/quizProvider.ts` (2 sites)

| # | Old call | Facade call | Portal / fail-closed notes |
|---|----------|-------------|----------------------------|
| 2.1 | `fetchCachedFromDB` L48-54 `getSupabaseClient()` + `.from('quiz_sessions').select('*').eq('topic_id',topicId).eq('ai_generated',true).limit(10)` | `governedQuery('quiz_sessions','*',userId?)` + same `.eq('topic_id',...).eq('ai_generated',true).limit(10)`. **Open point for implementer:** `fetchCachedFromDB(topicId)` currently takes no `userId`; governed read without `userId` returns portal-filtered-but-unowned rows. Spec requires threading the caller `userId` (or `getAuthenticatedUser()` inside, failing closed to `[]` when unauthenticated) so the owner filter applies. Do NOT ship owner-less filtering as "done". | Portal preserved; `curriculumScopeFor` grounding path (L10-14, L22-44) is untouched — it already uses `portalFromMode(mode)`. Keep: error → `logSupabaseError` + `return []`; empty → `[]`. |
| 2.2 | `getQuizBatch` persist L124-143 `getSupabaseClient()` + `getAuthenticatedUser()` + `Promise.all(generated.map(q => supabase.from('quiz_sessions').insert({...})))` | `const user = await getAuthenticatedUser()` (keep), then one `governedWrite('quiz_sessions', user.id, rows, 'insert')` with the same row shape (`user_id, subject_id, topic_id, question_text, options, correct_index, explanation, ai_generated:true, score:0, total:1`) | Portal stamped per active mode. Keep the surrounding `try/catch` → `console.warn('[FALLBACK] Could not persist...')`: persist failure must not fail generation. Keep the empty-batch rule (L152-156): failed generation returns `[]`, never fabricated questions. |

### File 3 — `lib/api.ts` (1 site)

| # | Old call | Facade call | Portal / fail-closed notes |
|---|----------|-------------|----------------------------|
| 3.1 | `generateStudyRoadmap` persist L195-208 `getSupabaseClient()` + `getAuthenticatedUser()` + `resolveTopicId(...)` + `client.from('cached_roadmaps').upsert({...}, { onConflict:'user_id,topic_id' })` | Keep `getAuthenticatedUser()` + `resolveTopicId(...)` + `if (resolvedTopicId)` guard exactly; replace write with `governedWrite('cached_roadmaps', user.id, { user_id:user.id, subject_id:subjectId, topic_id:resolvedTopicId, roadmap_json:result.data }, 'upsert', { user_id:user.id, topic_id:resolvedTopicId })` | `upsert` conflict mapping: today's `{ onConflict:'user_id,topic_id' }` must survive via `matchFields` (keys joined to `onConflict` per `governedWrites.ts:105-107`). Keep: `logSupabaseError` on error; outer `catch` → `logEvent('WARN', ...)` and generation still succeeds. Gate `result.provider !== 'cache'` unchanged — cached results are not re-persisted. |

Import changes: `lib/api.ts` keeps `getAuthenticatedUser, logSupabaseError` from
`supabaseOps`; drop `getSupabaseClient` once site 3.1 is the last user in that
file (verify by grep). Same for `lib/quizProvider.ts` (`getAuthenticatedUser`
stays, `getSupabaseClient` goes) and `lib/progress.ts` (above).

## What must NOT change

- `lib/governedIntelligence.ts`, `src/infrastructure/database/*`, validator rules.
- AI reliability path (`executeWithReliability`, provider selection, `RoadmapSchema`
  validation, typed fallbacks) — persist-gating conditions byte-identical.
- Quiz grounding (`retrieveQuizGrounding`, `curriculumScopeFor`) and mastery math
  in `lib/progress.ts` L56-63.
- No new portal; German-track constraint (ADR-011/012) unaffected.

## Boundary proof plan (for the implementing sprint)

1. `grep -rn "\.from('" lib/ app/ components/ screens/ hooks/ store/ src/` —
   expect zero feature-code `.from()` outside `lib/governedIntelligence.ts`,
   `src/infrastructure/database/` internals, `lib/supabase*.ts`, tests/mocks.
2. `node scripts/architecture/validate_boundaries.js` → 0 violations.
3. `grep -rn "getSupabaseClient()" lib/progress.ts lib/quizProvider.ts lib/api.ts` → no hits.
4. `grep -rn "governedQueries|governedWrites|taxonomyGuards" lib/ app/ | grep import` → no hits outside the facade.
5. Behavior probes (fail-closed kept): progress read-error → no write attempted;
   quiz persist failure → batch still returned + warn logged; roadmap cache-hit →
   no write; unauthenticated quiz-cache read → `[]`, no leak.

## Acceptance

- Zero feature-code `.from()` outside facade/`Database` (proof log 1).
- Boundary validator 0 violations.
- Full suite green: `npm run typecheck` (0), `npm run lint` (0/0),
  `npm test`, `node scripts/qa/qa_runner.js`, `npm run build`
  (`npx expo export --platform web`).
- Sprint note under `sprints/` + evidence under `docs/evidence/` +
  `STATUS.md`/`CHANGELOG.md` updated per Constitution Art VI.

## Risks / notes

- Site 1.3 (`update` by row `id`) is the only shape risk: governed `update`
  scopes by owner+portal and takes a single object. If row-identity threading
  proves awkward, fall back to read-then-upsert and record the decision.
- Site 2.1 needs a `userId` source decision (caller param vs
  `getAuthenticatedUser`); either is acceptable iff unauthenticated fails
  closed to `[]` and the owner filter is always applied.
