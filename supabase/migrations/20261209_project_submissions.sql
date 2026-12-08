-- ============================================================================
-- 20261209_project_submissions.sql — learner project submissions (SWE B6)
--
-- ADDITIVE + IDEMPOTENT. Safe to re-run: every statement is guarded
-- (IF NOT EXISTS / to_regclass / policy drop-and-recreate) so the harness
-- can apply this migration twice and get a clean no-op the second time.
--
-- Model: class `user` (owner read/write on `user_id`, per the 20261104 RLS
-- hardening taxonomy). Natural key UNIQUE (user_id, topic_id, title) so
-- writes upsert idempotently; the governed layer uses
-- `on_conflict=user_id,topic_id,title` with `resolution=merge-duplicates`.
--
-- `topic_id` is UUID with an FK into `public.topics(id)` because the
-- canonical topics spine uses UUID ids (see the RLS fixture + schema.sql).
-- No `portal_type` column: the row is one learner artifact, not partitioned
-- by portal, so `TABLE_GOVERNANCE` registers
-- `project_submissions: { ownerColumn: 'user_id', portalScoped: false }`.
-- ============================================================================

-- ── 1. Table ────────────────────────────────────────────────────────────────
create table if not exists public.project_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid not null references public.topics(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  artifact_url text,
  reflection text,
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'reviewed')),
  score numeric check (score is null or (score >= 0 and score <= 100)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, topic_id, title)
);

-- ── 2. RLS: owner-only, forced, fail-closed ─────────────────────────────────
do $$
begin
  if to_regclass('public.project_submissions') is null then
    raise exception '20261209: public.project_submissions missing after CREATE TABLE';
  end if;

  -- Drop-then-recreate so a re-run converges instead of stacking duplicates.
  -- pg_temp helpers from 20261104 do not persist across sessions, so the drop
  -- is inlined here rather than borrowed from that migration.
  execute (
    select coalesce(
      string_agg(format('drop policy %I on public.project_submissions', policyname), '; '),
      'select 1'
    )
    from pg_policies
    where schemaname = 'public' and tablename = 'project_submissions'
  );

  execute 'alter table public.project_submissions enable row level security';
  execute 'alter table public.project_submissions force row level security';

  -- Risk closed: anon (or PUBLIC) retaining privileges even when RLS has no
  -- matching policy. Privileges are removed at the grant layer too.
  execute 'revoke all on table public.project_submissions from anon';
  execute 'revoke all on table public.project_submissions from public';
  execute 'grant select, insert, update, delete on table public.project_submissions to authenticated';

  -- Owner full row access. `(select auth.uid())` is evaluated once per
  -- statement, not per row (Supabase's documented RLS performance pattern).
  -- WITH CHECK on the write policies refuses re-homing a row to another user.
  execute $pol$
    create policy et_project_submissions_owner_select
      on public.project_submissions for select to authenticated
      using ((select auth.uid()) = user_id)
  $pol$;
  execute $pol$
    create policy et_project_submissions_owner_insert
      on public.project_submissions for insert to authenticated
      with check ((select auth.uid()) = user_id)
  $pol$;
  execute $pol$
    create policy et_project_submissions_owner_update
      on public.project_submissions for update to authenticated
      using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id)
  $pol$;
  execute $pol$
    create policy et_project_submissions_owner_delete
      on public.project_submissions for delete to authenticated
      using ((select auth.uid()) = user_id)
  $pol$;
end;
$$;

-- ── 3. Post-condition: fail closed, never fail open ─────────────────────────
do $$
declare
  forced boolean;
  policy_count int;
begin
  if to_regclass('public.project_submissions') is null then
    raise exception '20261209: public.project_submissions missing at post-condition';
  end if;

  select relforcerowsecurity into forced
    from pg_class where oid = to_regclass('public.project_submissions');
  if coalesce(forced, false) = false then
    raise exception '20261209: RLS is not FORCED on public.project_submissions';
  end if;

  select count(*) into policy_count
    from pg_policies
    where schemaname = 'public'
      and tablename = 'project_submissions'
      and policyname like 'et\_project\_submissions\_%';
  if policy_count <> 4 then
    raise exception '20261209: expected 4 et_ policies, found %', policy_count;
  end if;
end;
$$;
