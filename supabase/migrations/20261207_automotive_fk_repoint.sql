-- ============================================================
-- Sprint 106 · Layer 2 — repoint learner writes to the canonical spine
-- Date: 2026-12-06
--
-- The engine writes quiz_sessions / user_progress rows against the canonical
-- `subjects` / `topics` ids, but the production FKs still referenced the
-- renamed `legacy_subjects` / `legacy_topics` tables. A canonical subject id
-- would therefore fail the FK even after Layer 1 seeded it.
--
-- This migration is additive, idempotent and transactional:
--   * it only drops a legacy FK on a column when no canonical FK exists yet;
--   * it then adds the canonical FK with the original ON DELETE behaviour;
--   * re-running is a no-op once the canonical FK is present.
--
-- Safe with zero rows (production today) and with populated rows: the FK is
-- validated on add, so unexpected legacy references abort the transaction
-- instead of being silently accepted (fail closed).
-- ============================================================

BEGIN;

DO $$
DECLARE
  spec record;
  old_con record;
  has_canonical boolean;
  has_table boolean;
  has_column boolean;
BEGIN
  FOR spec IN
    SELECT * FROM (VALUES
      ('quiz_sessions', 'subject_id',           'subjects', 'quiz_sessions_subject_id_fkey',    'CASCADE'),
      ('quiz_sessions', 'topic_id',             'topics',   'quiz_sessions_topic_id_fkey',      'NO ACTION'),
      ('user_progress', 'subject_id',           'subjects', 'user_progress_subject_id_fkey',    'CASCADE'),
      ('user_progress', 'topic_id',             'topics',   'user_progress_topic_id_fkey',      'CASCADE'),
      ('profiles',      'preferred_subject_id', 'subjects', 'profiles_preferred_subject_id_fkey','NO ACTION')
    ) AS t(tbl, col, ref, conname, ondelete)
  LOOP
    -- Fail safe on a fresh/partial schema: a table or column that does not
    -- exist here cannot carry this FK, so skip it rather than aborting the
    -- whole transaction. On hosted/production both exist and the repoint runs.
    SELECT to_regclass(format('public.%I', spec.tbl)) IS NOT NULL INTO has_table;
    IF NOT has_table THEN
      CONTINUE;
    END IF;

    SELECT EXISTS (
      SELECT 1
      FROM pg_attribute a
      WHERE a.attrelid = format('public.%I', spec.tbl)::regclass
        AND a.attname = spec.col
        AND a.attnum > 0
        AND NOT a.attisdropped
    ) INTO has_column;
    IF NOT has_column THEN
      CONTINUE;
    END IF;

    -- Does a FK on this exact column already reference the canonical table?
    SELECT EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
      WHERE c.contype = 'f'
        AND c.conrelid = format('public.%I', spec.tbl)::regclass
        AND c.confrelid = format('public.%I', spec.ref)::regclass
        AND a.attname = spec.col
    ) INTO has_canonical;

    IF NOT has_canonical THEN
      -- Drop every FK on this column that still points at a legacy table.
      -- (Avoid a hard ::regclass cast so a fresh environment without the
      -- renamed legacy tables is still safe.)
      FOR old_con IN
        SELECT c.conname
        FROM pg_constraint c
        JOIN pg_attribute a
          ON a.attrelid = c.conrelid AND a.attnum = ANY (c.conkey)
        WHERE c.contype = 'f'
          AND c.conrelid = format('public.%I', spec.tbl)::regclass
          AND c.confrelid IN (
            to_regclass('public.legacy_subjects'),
            to_regclass('public.legacy_topics')
          )
          AND a.attname = spec.col
      LOOP
        EXECUTE format(
          'ALTER TABLE public.%I DROP CONSTRAINT %I',
          spec.tbl, old_con.conname
        );
      END LOOP;

      EXECUTE format(
        'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (%I) REFERENCES public.%I(id)%s',
        spec.tbl, spec.conname, spec.col, spec.ref,
        CASE spec.ondelete WHEN 'CASCADE' THEN ' ON DELETE CASCADE' ELSE '' END
      );
    END IF;
  END LOOP;
END $$;

COMMIT;
