# B1 — Hosted Canonical Data Repair (spec, no execution)

**Status:** VERIFIED DONE on production 2026-12-08 — 16 subjects / 47 topics, canonical FKs, `20261205/06/07` applied; no repair write needed. See `docs/evidence/2026-12-07-b1-hosted-verification.md`. Hosted quiz-write proof (B10) still owner-gated.
**Sources:** all paths below were read; nothing was run against hosted except read-only verification (2026-12-08).

## 1. Problem statement

Quiz writes on hosted cannot succeed: the engine resolves canonical `subjects`/`topics` ids, but hosted canonical tables were empty as of 2026-12-05 (`legacy_topics` held 13 rows), and the quiz-history embed failed because `quiz_sessions.topic_id` FK still pointed at `legacy_topics`. Two later migrations exist to fix this (`20261206` seed, `20261207` FK repoint), and a 2026-12-07 observation says both are now applied remotely — but row presence was never SELECT-verified. Until canonical rows are confirmed present, hosted topic-id resolution and quiz-session writes remain blocked.

## 2. Evidence and affected files

- Authoritative project: production `easytutor` (`https://iypolnvuwgdxzxviyxqr.supabase.co`, region `ap-southeast-2`) — CLI linked; proven by the 2026-12-05 hosted email loop (`docs/evidence/2026-12-05-hosted-email-loop-and-schema-reconcile.md:10-16`, sign-in → onboarding → Home, governed reads `200`). Local `supabase/config.toml:5` `project_id = "easytutor"`; no hardcoded `*.supabase.co` URL in `lib/`/`src/`/`app.json`/`vercel.json`; `.env.example` holds names only.
- Staging is NOT authoritative: owner-supplied ref `iatzrqsjgtqamtdkxnuq` + URL arrived with **no token and no permission widening** (STATUS Sprint 100 rows); `gh secret list` showed no staging secrets. `.github/workflows/staging-smoke.yml` fails closed on 5 missing `STAGING_*` secrets and has never had a real run. No staging claim is made.
- `20261205_portal_type_reconcile.sql` — applied to hosted with consent 2026-12-05 (`db push --linked`; dry-run showed one file); post-apply `portal_type` selects returned `200` on all three tables. Root cause documented in-file: `20260509_unique_constraints.sql` used `CREATE TABLE IF NOT EXISTS` + partial ALTER, so pre-existing tables never got `portal_type`.
- `20261206_automotive_curriculum_seed.sql` (97 lines) — 16 `subjects` + 47 topics (corrected from "48" in `2026-12-06-automotive-layers-1-to-5.md:89-92`), stable UUIDs, `source_status` DRAFT. `20261207_automotive_fk_repoint.sql` — repoints 5 FKs (quiz_sessions ×2, user_progress ×2, profiles ×1) to canonical tables, transactional + fail-closed.
- Fresh-db proof (local): `supabase db reset` applies all 45 migrations; DB holds 16/47 with canonical FKs (`2026-12-06-automotive-layers-1-to-5.md:89-92`).
- Remote-apply observation (not re-verified here): `supabase migration list --remote` against `easytutor` shows `20261206` + `20261207` applied with remote timestamps (`docs/evidence/2026-12-07-web-verification-automotive.md:81-87`; CHANGELOG `[1.20.1]`). That session pushed nothing — observation only. Supersedes the 2026-12-06 "not yet applied" note.
- Canonical emptiness (2026-12-05, unchanged since by any observed SELECT): `legacy_topics` 13 rows; canonical empty; quiz writes blocked; quiz *reads* recovered via bare-column fallback (`docs/evidence/2026-12-05-hosted-email-loop-and-schema-reconcile.md:153-165`).

## 3. Root cause

`20260403_portal_schema.sql` renamed `subjects`→`legacy_subjects`, `topics`→`legacy_topics` and recreated empty canonical tables, leaving data in `legacy_*`. No migration since has backfilled canonical reference rows on hosted except the automotive seed (structure-only, DRAFT). FKs kept pointing at `legacy_*` until `20261207`.

## 4. Proposed minimal change (after approval, owner-gated)

1. Read-only verify first: `supabase migration list --remote` (expect `20261205/20261206/20261207` applied); read-only `SELECT count(*)` on hosted `subjects`, `topics`, `legacy_topics`, `legacy_subjects` + sample `SELECT id,name` (service role or owner SQL editor; print counts only).
2. If canonical counts are 16/47 and FKs point at canonical tables, B1 is already DONE — record counts, stop, no write.
3. If canonical is empty/missing: apply ONLY the committed files in order (`20261206`, then `20261207` if not applied) via the owner's normal path with explicit consent; never hand-write rows. Do NOT invent subject/topic rows beyond the committed seed — non-automotive canonical data (KICD subjects, German `sd-*`) is a product-data decision still open (only `constants/subjects.ts:61-62` constants exist; no canonical DB seed for `sd-*`).
4. Re-run the read-only counts + FK check (`pg_constraint` join) + the hosted email-loop smoke (sign-in → Home, governed `200`s).

## 5. Database and application risks

- Seed subject upsert OVERWRITES `name/level/description/kicd_ref` on `ON CONFLICT (id)` — any product-side edits to those 16 rows would be clobbered on re-run. Topics upsert only touches `sort_order`/`form_level`, so title/subject corrections require a new migration, not a re-seed.
- `20261207` validates FKs on add: unexpected legacy references abort the transaction (fail-closed, safe) but leave the DB mid-plan — verify counts first.
- `profiles.preferred_subject_id` repoint: harmless on nulls; confirm no non-null legacy references before apply.
- No RLS change in either file; governed layer + `20261104` hardening unchanged.

## 6. Files expected to change

None for the repair itself (migrations already committed). On confirm-done: `STATUS.md` (hosted seed state), `CHANGELOG.md` (Unreleased or patch note), `docs/evidence/` (new dated proof). If gaps found (e.g. missing `sd-*` seed): NEW migration file(s) + tests, as a separate spec.

## 7. Tests and verification commands (read-only until approval)

- `supabase migration list --remote` — expect `20261205`, `20261206`, `20261207` with remote timestamps (counts as B1 pre-condition, not proof of rows).
- Hosted read-only: `SELECT count(*) FROM public.subjects;` / `topics;` / `legacy_topics;` — record counts; `SELECT id,name FROM public.subjects ORDER BY id;` (names only).
- FK check: `SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid IN ('quiz_sessions'::regclass,'user_progress'::regclass,'profiles'::regclass) AND contype='f';` — expect `REFERENCES subjects|topics`, not `legacy_*`. (`conrelid` is `oid`; string literals must be cast to `regclass` — the un-cast form fails with `22P02`.)
- Local parity (no hosted touch): `supabase db reset --no-seed` exit 0; RLS matrix `bash scripts/security/run_rls_matrix_local.sh` (251/251 per STATUS).
- Post-repair smoke (owner creds): hosted sign-in → Home reload (`200`s, no `42703`/`PGRST200`); quiz-write proof still needs a production test user (blocked: `/tmp/opencode/easytutor-live-user.json` missing).

## 8. Rollback strategy

- `20261205`: additive column + backfill; rollback = leave columns (harmless) — no destructive revert planned.
- `20261207`: FK repoint; rollback = re-add legacy FK (migration, owner consent). Low risk: tables near-empty on hosted.
- `20261206` seed rows: rollback = `DELETE FROM topics WHERE subject_id LIKE 'UNI-AUTO-%'` + `DELETE FROM subjects WHERE id LIKE 'UNI-AUTO-%'` in one transaction (owner only). Note the unique index `topics_subject_title_uidx` stays (harmless, used by idempotency).

## 9. Acceptance criteria

- [ ] `migration list --remote` shows `20261205/20261206/20261207` applied.
- [ ] Hosted `subjects` count = 16, `topics` = 47 (or new counts recorded with owner sign-off if product data changed).
- [ ] All 5 FKs reference canonical tables (constraint-def proof, not assumption).
- [ ] Hosted email-loop smoke green (`200`s, no `42703`/`PGRST200`).
- [ ] Evidence file records counts + constraint defs (values: counts and DDL only, never learner rows).

## 10. Human approvals required

- Daniel: consent to run read-only hosted queries; consent to push any migration if the verify shows a gap; product-data decision for non-automotive canonical rows (`sd-*`, KICD) — NOT guessed by the agent; production test-user credentials for quiz-write proof (still blocked).
