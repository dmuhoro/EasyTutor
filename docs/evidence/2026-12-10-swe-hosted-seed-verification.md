# SWE hosted seed verification — 2026-12-10 (CONFIRMED, read-only)

**Objective:** production-confirm the SWE canonical seed (`UNI-SWE-*`
subjects/topics from `supabase/migrations/20261208_swe_curriculum_seed.sql`)
using the B1 read-only method (`docs/evidence/2026-12-07-b1-hosted-verification.md`).
**Constraints honored:** read-only only; no migrations, seeds, inserts, updates,
deletes, or schema changes; no `.env*` file read or printed; no secret/token/
credential value inspected, printed, or exposed.

## Production target (record-confirmed, unchanged from B1)
- `supabase/.temp/project-ref` → `iypolnvuwgdxzxviyxqr` (project `easytutor`, production).
- Read-only SQL executed via `supabase db query --linked --read-only ...` (agent
  run; `--read-only` used so no mutation/confirmation path was taken).

## Read-only counts (observed 2026-12-10)

```sql
select count(*)::int as swe_subjects from public.subjects where id like 'UNI-SWE-%';
-- swe_subjects: 12

select count(*)::int as swe_topics from public.topics where subject_id like 'UNI-SWE-%';
-- swe_topics: 36
```

## Verdict

**SWE hosted seed IS VERIFIED present on hosted production.**

- `UNI-SWE-*` subjects: **12** (expected 12)
- `UNI-SWE-*` topics: **36** (expected 36)

This confirms the canonical SWE structure rows exist on the hosted project.
It does **not** by itself prove end-to-end learner drill flow, on-device
behavior, or hosted quiz-write persistence for a signed-in user (those are
separate proofs tracked in STATUS/sprints).

## Prior note (superseded)
An earlier same-day draft in this path marked verification as blocked
(stack/key unreachable). That note is superseded by the read-only counts above,
which were obtained directly against the linked production project on 2026-12-10.
