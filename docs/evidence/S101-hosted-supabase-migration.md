# Sprint 101 — hosted Supabase migration verification

**Date:** 2026-11-29 · **Target:** production Supabase project `iypolnvuwgdxzxviyxqr`
(project ref/name only; no credential or live value is recorded).

## Observed remote migration state

`supabase migration list --remote=iypolnvuwgdxzxviyxqr --output-format json`
reports local and remote migration `20261129` as present. No pending German
natural-key migration remains.

## Observed database constraint

A read-only remote query was run against `public.learning_retention_profiles`:

```sql
select c.conname, pg_get_constraintdef(c.oid), cl.relrowsecurity
from pg_constraint c
join pg_class cl on cl.oid = c.conrelid
where cl.oid = 'public.learning_retention_profiles'::regclass
  and c.conname = 'uq_learning_retention_natural_key';
```

Observed row:

- `conname`: `uq_learning_retention_natural_key`
- `definition`: `UNIQUE (user_id, subject_id, topic_id, subtopic_id, level)`
- `rls_enabled`: `true`

This matches `supabase/migrations/20261129_german_retention_natural_key.sql` and
confirms RLS remains enabled. No rows were inserted, updated, deleted or read from
any learner table.

## Boundary controls

- The read-only query used the hosted target without a database password or
  printed credential.
- A dry-run push was attempted but stopped at the login-role/password boundary;
  it did not write anything. Migration history and the direct schema query are the
  evidence used here.
- No service-role key, anon key, session token or learner datum appears in this
  file or in chat output.

## Not claimed

- No authenticated governed-write smoke under RLS was run; no live user token
  was available.
- No hosted AI call, device proof, staging smoke or app-path browser proof is
  claimed.
