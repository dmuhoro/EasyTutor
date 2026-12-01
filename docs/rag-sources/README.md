# RAG source documents (Layer B)

This directory is the intake location for licence-cleared source documents that
may be imported into EasyTutor through the governed RAG import path
(`scripts/rag/import-documents.mjs` + `scripts/rag/governedImporter.ts`).

## Rules

1. **No documents may be added without a written licence/rights basis.**
   Third-party, copyrighted or official material (DW, Goethe, telc, KICD, etc.)
   is prohibited until Daniel reviews the licence and provenance.
2. **All imports are USER_PRIVATE by default.** The importer calls the shipped
   `storeChunks` path, which always writes `curriculum_scope: 'USER_PRIVATE'`.
   `sourceStatus: 'USER_PRIVATE'` and `provenance: 'user_imported'` are stored
   in each chunk's JSONB `metadata`; they are not invented table columns. No
   OFFICIAL or COMMUNITY claim is made by import.
3. **Imports go through the governed database boundary** (`documents` and
   `document_chunks` tables, owner-column `user_id`, portal-scoped, with
   deterministic UUID ids). No direct Supabase writes from UI code.
4. **No document is imported without `--license-confirmed`.** The import script
   exits with an error if this flag is absent.
5. **No secrets, tokens, learner data or PII** may be present in any document.
   The validator rejects documents containing API keys, JWTs, emails, phone
   numbers or card-like numbers; rejection messages name the pattern only and
   never echo the matched material.

## Current state

This directory is intentionally empty. No licence-cleared documents have been
supplied. Layer B infrastructure (validator, chunker, governed importer,
adversarial tests) is implemented but no import has been performed.
Changed-content cleanup is not implemented: re-importing a modified source does
not delete its prior chunks. Do not rely on a re-import to replace content until
that behaviour is specified and tested.

Layer B remains **blocked on owner input**: supply licence-cleared documents,
a written licence/rights basis and a named human reviewer before any import
can occur.
