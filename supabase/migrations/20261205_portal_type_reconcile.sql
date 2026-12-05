-- 20261205_portal_type_reconcile.sql
--
-- Root cause: 20260509_unique_constraints.sql created these tables with
-- `CREATE TABLE IF NOT EXISTS`, then ALTERed only a subset of the governance
-- columns. On any database where the table already existed (which is the live
-- hosted project), the `portal_type` column was silently never added even
-- though the migration was recorded as applied. The governed read/write layer
-- correctly filters/stamps `portal_type`, so those tables returned
-- `42703 column ... portal_type does not exist` and the authenticated loop
-- could not sync progress or roadmaps.
--
-- This migration is additive and idempotent. It backfills existing rows from
-- the learner's stored mode before enforcing NOT NULL so no existing row is
-- re-labelled as `high_school` by accident. Every optional source column is
-- guarded, so the migration is safe on a drifted schema.

do $$
declare
  profiles_mode_col boolean := exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'profiles'
       and column_name = 'learning_mode'
  );
  roadmaps_mode_col boolean := exists (
    select 1 from information_schema.columns
     where table_schema = 'public' and table_name = 'cached_roadmaps'
       and column_name = 'learning_mode'
  );
begin
  -- user_progress -------------------------------------------------------------
  if to_regclass('public.user_progress') is not null then
    alter table public.user_progress add column if not exists portal_type text;

    if profiles_mode_col then
      update public.user_progress up
         set portal_type = case p.learning_mode
               when 'university' then 'university'
               when 'self_directed' then 'knowledge_explorer'
               else 'high_school'
             end
        from public.profiles p
       where up.user_id = p.id
         and up.portal_type is null;
    end if;

    update public.user_progress set portal_type = 'high_school' where portal_type is null;
    alter table public.user_progress alter column portal_type set default 'high_school';
    alter table public.user_progress alter column portal_type set not null;
  end if;

  -- quiz_sessions -------------------------------------------------------------
  if to_regclass('public.quiz_sessions') is not null then
    alter table public.quiz_sessions add column if not exists portal_type text;

    if profiles_mode_col then
      update public.quiz_sessions qs
         set portal_type = case p.learning_mode
               when 'university' then 'university'
               when 'self_directed' then 'knowledge_explorer'
               else 'high_school'
             end
        from public.profiles p
       where qs.user_id = p.id
         and qs.portal_type is null;
    end if;

    update public.quiz_sessions set portal_type = 'high_school' where portal_type is null;
    alter table public.quiz_sessions alter column portal_type set default 'high_school';
    alter table public.quiz_sessions alter column portal_type set not null;
  end if;

  -- cached_roadmaps -----------------------------------------------------------
  if to_regclass('public.cached_roadmaps') is not null then
    alter table public.cached_roadmaps add column if not exists portal_type text;

    if roadmaps_mode_col and profiles_mode_col then
      update public.cached_roadmaps cr
         set portal_type = case coalesce(cr.learning_mode, p.learning_mode)
               when 'university' then 'university'
               when 'self_directed' then 'knowledge_explorer'
               else 'high_school'
             end
        from public.profiles p
       where cr.user_id = p.id
         and cr.portal_type is null;
    elsif roadmaps_mode_col then
      update public.cached_roadmaps
         set portal_type = case learning_mode
               when 'university' then 'university'
               when 'self_directed' then 'knowledge_explorer'
               else 'high_school'
             end
       where portal_type is null;
    elsif profiles_mode_col then
      update public.cached_roadmaps cr
         set portal_type = case p.learning_mode
               when 'university' then 'university'
               when 'self_directed' then 'knowledge_explorer'
               else 'high_school'
             end
        from public.profiles p
       where cr.user_id = p.id
         and cr.portal_type is null;
    end if;

    update public.cached_roadmaps set portal_type = 'high_school' where portal_type is null;
    alter table public.cached_roadmaps alter column portal_type set default 'high_school';
    alter table public.cached_roadmaps alter column portal_type set not null;
  end if;
end
$$;
