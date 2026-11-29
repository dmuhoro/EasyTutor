-- Sprint 101 L2 — idempotent natural key for the shipped retention table.
-- German drill writes reuse `learning_retention_profiles`; they do not create
-- a second SRS table. The existing UUID primary key cannot support a stable
-- per-lexeme governed upsert before a review has produced a row id, so add a
-- deterministic natural key. Owner-only RLS from 20260522 / 20261104 is unchanged.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_learning_retention_natural_key'
      AND conrelid = 'public.learning_retention_profiles'::regclass
  ) THEN
    ALTER TABLE public.learning_retention_profiles
      ADD CONSTRAINT uq_learning_retention_natural_key
      UNIQUE (user_id, subject_id, topic_id, subtopic_id, level);
  END IF;
END $$;

COMMENT ON CONSTRAINT uq_learning_retention_natural_key
  ON public.learning_retention_profiles IS
  'One governed retention profile per owner/subject/topic/lexeme/level; used by German drill upserts.';
