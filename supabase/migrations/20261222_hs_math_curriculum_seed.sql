-- ============================================================
-- Sprint 126 · Layer 1 (D13/D1) — Canonical KCSE Mathematics curriculum
-- Date: 2026-12-22
--
-- Seeds the canonical `public.subjects` / `public.topics` spine for
-- `hs-math` (Mathematics, high_school) from constants/subjects.ts and
-- constants/topics.ts. STRUCTURE ONLY: topic titles and subtopic index terms
-- from the KCSE syllabus — no textbook prose, scans or copyrighted text.
--
-- The core learner journey writes `quiz_sessions.topic_id` and
-- `user_progress.topic_id` with FK references to `topics(id)`. Hosted had
-- only university canonical rows (UNI-AUTO-*, UNI-SWE-*), so every
-- Mathematics quiz/progress write failed the FK (docs/evidence/2026-12-07-b1-
-- hosted-verification.md, 2026-12-10-swe-hosted-seed-verification.md).
--
-- Idempotent: topic ids are stable UUIDs from lib/stableId.ts
-- (`stableHashId('<subject_id>|<topic title>')`, exposed as
-- `canonicalTopicId()` in lib/resolveTopicId.ts), and the unique
-- (subject_id, title) index makes re-runs an update, never a duplicate.
-- tests/knowledge/hsMathCurriculum.test.ts keeps constants, resolver and this
-- migration in lockstep.
-- ============================================================

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS topics_subject_title_uidx
  ON public.topics (subject_id, title);

INSERT INTO public.subjects (id, name, icon, level, description, kicd_ref) VALUES
  ('hs-math', 'Mathematics', '🧮', 'high_school', 'KCSE Mathematics (Form 1–4)', 'KICD/MAT/001')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  icon = EXCLUDED.icon,
  level = EXCLUDED.level,
  description = EXCLUDED.description,
  kicd_ref = EXCLUDED.kicd_ref;

INSERT INTO public.topics (id, subject_id, title, subtopics, form_level, sort_order) VALUES
  ('525293cf-c922-44a5-8b70-676a1c748865', 'hs-math', 'Algebra', '["Linear Equations","Quadratic Equations","Simultaneous Equations","Inequalities","Sequences and Series","Logarithms","Indices"]'::jsonb, 'KCSE Syllabus', 1),
  ('efcd8224-9af6-485d-853b-7a797ac48b71', 'hs-math', 'Geometry', '["Angles and Triangles","Circles","Transformations","Congruence and Similarity","Area and Perimeter","Volume and Surface Area"]'::jsonb, 'KCSE Syllabus', 2),
  ('64bb289b-fa99-4c19-8e22-74825f4584b4', 'hs-math', 'Trigonometry', '["Trigonometric Ratios","Trigonometric Identities","Solving Triangles","Bearings","Angles of Elevation and Depression"]'::jsonb, 'KCSE Syllabus', 3),
  ('16c4a3a5-73d9-486d-851d-abc8899eab03', 'hs-math', 'Statistics', '["Data Collection and Organization","Measures of Central Tendency","Measures of Dispersion","Probability","Frequency Distributions"]'::jsonb, 'KCSE Syllabus', 4),
  ('f0671145-d16b-4c19-810c-8d5cc2c2bd5e', 'hs-math', 'Numbers', '["Integers","Fractions and Decimals","Percentages","Ratio and Proportion","Rates and Variations"]'::jsonb, 'KCSE Syllabus', 5),
  ('63fdf56f-1dd3-458e-8e2e-20e170d1dbed', 'hs-math', 'Calculus', '["Differentiation","Integration","Applications of Calculus"]'::jsonb, 'KCSE Syllabus', 6)
ON CONFLICT (id) DO UPDATE SET
  subject_id = EXCLUDED.subject_id,
  title = EXCLUDED.title,
  subtopics = EXCLUDED.subtopics,
  form_level = EXCLUDED.form_level,
  sort_order = EXCLUDED.sort_order;

COMMIT;
