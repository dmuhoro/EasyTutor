# B1 Hosted Verification Report — 2026-12-07 (production-confirmed, read-only)

**Approval:** owner-approved B1 read-only production verification per `docs/implementation/B1-hosted-canonical-data-repair.md`.
**Constraints honored:** no migrations, seeds, inserts, updates, deletes, or schema changes; no secret/token/credential inspected, printed, or exposed; staging never treated as authoritative; nothing inferred or repaired; uncommitted work preserved.
**Timestamps:** initial blocked attempt 2026-12-07 (session `01a251d6-6269-7aa0-8b88-52a563222b44`); live verification completed 2026-12-08.

## 1. Authoritative production project identity — CONFIRMED

- `supabase/.temp/project-ref`: `iypolnvuwgdxzxviyxqr` (project name `easytutor`, production). (record-confirmed)
- Matches hosted loop evidence (`docs/evidence/2026-12-05-hosted-email-loop-and-schema-reconcile.md`) and Vercel production `easytutor-ten.vercel.app`. No conflicting project reference found in `lib/`, `src/`, `app.json`, `vercel.json`, or `supabase/config.toml`. (source-confirmed)

## 2. Migration application records — PRODUCTION-CONFIRMED

Command (authenticated Supabase CLI, read-only): `supabase migration list --remote`

Result (2026-12-08): migrations `20260403` … `20261207` all present with matching remote timestamps on `easytutor` (`iypolnvuwgdxzxviyxqr`, production). Specifically `20261205`, `20261206`, `20261207` are applied. No migration was pushed by this verification.

## 3. Canonical row counts and content — PRODUCTION-CONFIRMED

Read-only PostgREST `SELECT` using the **public anon key** shipped in the deployed `easytutor-ten.vercel.app` bundle (public value, no secret). `subjects`/`topics` RLS allows `SELECT USING (true)` (`20260403_portal_schema.sql`).

| Table | Count |
|---|---|
| `subjects` | 16 |
| `topics` | 47 |
| `legacy_subjects` | 8 |
| `legacy_topics` | 13 |

- All 16 `subjects` are `level = university`, ids prefixed `UNI-AUTO-*` (Automotive Engineering units). **0 `sd-*` subjects.**
- All 47 `topics` belong to `UNI-AUTO-*` subjects (47/47). Topic column is `title` (not `name`).
- No unexpected duplicate rows observed in the counted result sets.

## 4. Foreign keys — PRODUCTION-CONFIRMED (owner SQL, read-only)

Owner ran in Supabase SQL Editor (project `iypoln…`), read-only:

```sql
SELECT conname, pg_get_constraintdef(oid) AS def
FROM pg_constraint
WHERE conrelid IN (
  'public.quiz_sessions'::regclass,
  'public.user_progress'::regclass,
  'public.profiles'::regclass
)
  AND contype = 'f'
ORDER BY conrelid::regclass::text, conname;
```

Result (8 rows): `profiles.preferred_subject_id -> subjects(id)`; `quiz_sessions.subject_id -> subjects(id)`; `quiz_sessions.topic_id -> topics(id)`; `user_progress.subject_id -> subjects(id)`; `user_progress.topic_id -> topics(id)` (plus the 3 `user_id/id -> auth.users` FKs). **All five domain FKs reference canonical `subjects`/`topics`, not `legacy_*`.**

## 5. Staging

Not touched. No token exists; `staging-smoke.yml` fails closed on missing `STAGING_*` secrets.

## Verdict

**B1 data state is VERIFIED on production: no gap, no repair write needed.** Canonical subjects/topics (16/47) are present, FKs point at canonical tables, migrations 20261205/06/07 are applied. The earlier "canonical empty / quiz writes blocked" (2026-12-05) is resolved by the applied 20261206/20261207 migrations and is no longer the blocker.

## Still blocked (honest)

- **Hosted quiz-write proof (B10):** requires a production test-user credential (owner-gated). The local real-database quiz write IS proven (`2026-12-07-web-verification-automotive.md`), but a hosted `quiz_sessions`/`user_progress` write by a real user is not yet production-confirmed.
- **On-device verification:** no Android device/emulator (`adb devices` empty) — owner/device-gated.
- **Groq/hosted-model functional proof (Layer 5 hosted leg):** needs an allowed origin/deployment + key in the real environment; ai-proxy was stubbed at HTTP boundary in local proof. Not a claim Groq was called.
- **Non-automotive canonical data (`sd-*`, KICD subject rows in canonical tables):** none exist in hosted canonical tables (0 `sd-*` confirmed). Seeding them is a product-data decision (D1 recorded: SWE as `UNI-SWE-*` in `university`, cross-linked to `knowledge_explorer`) and requires a new migration + owner consent — NOT guessed.

