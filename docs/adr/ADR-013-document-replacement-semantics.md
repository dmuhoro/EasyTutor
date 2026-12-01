# ADR 013: Document replacement semantics for private RAG imports

**Status:** Proposed (2026-12-01) · Extends ADR-009 (private imports, FTS-first
retrieval) and ADR-006 (database governance layer) for re-imported documents.

**This ADR specifies behaviour; it does not claim that any real document has been
imported.** A real import still requires a licence-cleared document, a written
rights basis and a named human reviewer (the Layer B owner gate).

## Context

`storeChunks` (`lib/knowledge.ts`) is the shipped, governed ingestion path. It
upserts a parent `documents` row and upserts each chunk by a deterministic UUID,
so re-importing an *unchanged* plan is idempotent.

It does not remove chunks that belonged to an earlier version of the same
source. When a re-imported document shrinks or its text changes, the old chunks
survive and retrieval can cite content the learner has already removed. That gap
is documented in `docs/evidence/S101-B-rag-import-staging.md` and must not be
claimed as solved until this ADR's behaviour is implemented and proven.

## Decision

Add an explicit **replacement** entry point. `storeChunks` and
`importDocumentPlan` keep their current upsert semantics for paste and library
callers; replacement is opt-in through a separate function.

### What identifies "the same document"

The document id is `stableHashId(`${plan.source_dir}|${document}`)` — a
deterministic UUID derived from the source directory and the file name.

| Change | Same document id? | Replacement behaviour |
|---|---|---|
| Text grows, shrinks or changes | Yes | New chunk set is written; chunks whose ids are not in the new set are deleted. |
| Paragraphs reordered | Yes | Ids are position+content derived, so a moved paragraph gets a new id; its old id is stale and removed. |
| File renamed or moved | **No** | It is a new document. The old document and its chunks are untouched. Removing the old one is a separate, explicit delete. |
| `source_dir` changes | **No** | Same as renamed/moved: a new document. |

Only the exact `(source_dir, file name)` pair is replaced. A replacement never
guesses that a differently named file is "the same" source.

### How stale chunk ids are found

After the new chunk set has been written, the importer reads the document's
existing chunk ids through the governed boundary, owner-scoped and
portal-scoped:

```
SELECT id FROM document_chunks
WHERE user_id = <authenticated owner>
  AND portal_type = <resolved portal>
  AND document_id = <document id>
```

The stale set is `existing ids − new deterministic ids`. Ids present in both
sets are the same chunk (same document, same position, same content) and are
untouched. The stale set is deleted in batches of at most 100 ids per request.

Deleting an id that is already absent is a no-op and is not an error.

### Failure model (deliberately not atomic)

Order of operations per document:

1. Write the parent `documents` row (needed for the chunk foreign key).
2. Write **all** new chunks.
3. Only if every new chunk write succeeded, find and delete the stale chunks.

Consequences:

- **New-write failure (including one chunk in a batch):** no stale delete is
  attempted. Pre-existing chunks are preserved, any chunks already written by
  this attempt remain, and the call throws an explicit governance error. A
  retry re-writes the deterministic ids and converges.
- **Stale-delete failure:** the new chunks remain, the undeleted stale chunks
  remain, and the call throws. Success is never reported.
- **Partial batch delete:** if a later batch fails, earlier batches have already
  been deleted. The call still throws; the document may contain new chunks only,
  or new plus stale chunks. This is recorded, not hidden.

Replacement is therefore **not atomic**. Old and new chunks may briefly coexist
between step 2 and step 3, and retrieval can observe both during that window.

**Deferred alternative:** a single-transaction RPC
(`replace_document_chunks(document_id, owner, portal, chunks)`) that writes and
deletes inside one PostgreSQL transaction. It is deferred because it requires a
forward-only migration, a hosted apply (an owner step), and a new RPC surface
that duplicates the governed write path. This ADR does not authorise that
migration.

### Parent document row consistency

The parent row must exist before chunks are written (foreign key). Because the
document id and the `title` are both derived from the same
`source_dir|file name` seed, a replacement for an existing document re-upserts
an identical `title`; no user-visible parent field can change for the same id.

A failed replacement therefore leaves:

- for a new document: the parent row plus any successfully written new chunks,
  with no stale chunks to preserve;
- for an existing document: the unchanged parent row, all pre-existing chunks,
  and any new chunks written before the failure.

A rename or move is a new document id and does not mutate the old parent row.

### Empty documents are rejected

A replacement whose new chunk set is empty is rejected before any write. An
empty file must never silently erase a learner's notes. Removing a document is
a separate, explicit delete operation, not a replacement with zero chunks.

### Idempotency

Replaying the same plan produces the same document id and chunk ids, upserts the
same rows and deletes nothing (the stale set is empty). Counts are unchanged
after any number of replays.

### Ownership, portal and USER_PRIVATE

- Every write continues to go through `Database.governedWrite`.
- Every delete goes through a governed delete that requires an owner, a portal
  and a document id, refuses an unscoped call, and batches ids.
- The delete boundary resolves the authenticated user and refuses when the
  supplied owner is not that user, so it cannot target another learner.
- `storeChunks` stamps `curriculum_scope = 'USER_PRIVATE'` regardless of caller
  intent. Replacement does not weaken that.
- RLS (`et_owner_delete` on `document_chunks`, owner `user_id`) remains the
  backstop: a delete that escapes the filters still cannot remove another
  owner's rows.

### Anything that persists a chunk id

A repository grep found no shipped path that persists `document_chunks.id`:

- citations (`lib/citations.ts`, `screens/tabs/study.tsx`,
  `screens/tutor/session.tsx`) are built from chunk **metadata** (`source`,
  `chapter_no`, `page`) plus the excerpt; the chunk id is not stored.
- chat messages store those citation objects, not chunk ids.

Graceful behaviour if a future feature does persist a chunk id: a missing chunk
must be surfaced as "source no longer available" and never silently re-fetched,
re-invented or pointed at a different chunk. Existing citations remain readable
as historical metadata + excerpt.

### Concurrency limitation

Two simultaneous replacements of the same document are not coordinated. Both
may write, both may compute a stale set, and one may delete ids the other just
wrote. There is no advisory lock in this ADR. Callers must not run overlapping
replacements for the same document; a lock or the transactional RPC above would
be required to make this safe. This limitation is recorded, not hidden.

## Consequences

- The importer can now honour "the document changed" without resurrecting
  deleted text.
- The write path stays on the shipped governance boundary; no direct Supabase
  write is introduced.
- Replacement is honest about its non-atomicity and concurrency limits.
- The stale-delete path is an additive capability; default `storeChunks`
  behaviour for paste and library callers is unchanged.
- The deferred transactional RPC remains the path to atomicity and needs an
  owner-approved hosted migration.

## Evidence

- Unit red/green proof and exact counts:
  `docs/evidence/S101-B-rag-import-staging.md`; tests in
  `tests/rag/documentReplacement.test.ts`.
- RLS coverage for owner and cross-user `DELETE` on `document_chunks`:
  `supabase/tests/wave1_rls_matrix.sql` (`DELETE|A|document_chunks|row=A`,
  `DELETE|A|document_chunks|row=B`, `DELETE|B|document_chunks|row=B`) and
  `docs/security/RLS_MATRIX.md` (`document_chunks`, class `user`).
- Real PostgREST + JWT proof of the exact scoped filter shape the boundary
  issues (`user_id` + `portal_type` + `document_id` + `id=in.(…)`):
  `scripts/security/rls_matrix_rest.mjs` (`runScopedReplacementDelete`), run by
  `bash scripts/security/run_rls_matrix_local.sh` (251/251 pass).
