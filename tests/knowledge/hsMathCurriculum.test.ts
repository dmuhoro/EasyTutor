import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SUBJECTS } from '../../constants/subjects';
import { TOPICS } from '../../constants/topics';
import { canonicalTopicId, resolveTopicId } from '../../lib/resolveTopicId';
import { mockSupabase } from '../utils/mockSupabase';

const SEED_MIGRATION = resolve(
  __dirname,
  '../../supabase/migrations/20261222_hs_math_curriculum_seed.sql',
);

const MATH_TOPICS = TOPICS.filter((t) => t.subject_id === 'hs-math').sort(
  (a, b) => a.sort_order - b.sort_order,
);

describe('canonical hs-math curriculum seed (D13/D1)', () => {
  it('has one canonical high-school Mathematics subject and six KCSE topics locally', () => {
    const subject = SUBJECTS.find((s) => s.id === 'hs-math');
    expect(subject).toMatchObject({
      id: 'hs-math',
      name: 'Mathematics',
      level: 'high_school',
      kicd_ref: 'KICD/MAT/001',
    });
    expect(MATH_TOPICS.map((t) => t.title)).toEqual([
      'Algebra',
      'Geometry',
      'Trigonometry',
      'Statistics',
      'Numbers',
      'Calculus',
    ]);
  });

  it('seed migration matches every local topic title and derived canonical UUID (no drift)', () => {
    const sql = readFileSync(SEED_MIGRATION, 'utf8');
    expect(sql).toContain(`'hs-math'`);
    expect(sql).toContain(`'KICD/MAT/001'`);
    for (const topic of MATH_TOPICS) {
      expect(sql).toContain(`'${topic.title}'`);
      // The FK target is topics.id; a mismatch here blocks every quiz/progress write.
      expect(sql).toContain(`'${canonicalTopicId('hs-math', topic.title)}'`);
      expect(sql).toContain(JSON.stringify(topic.subtopics));
    }
  });

  it('seed migration is transactional and idempotent by construction', () => {
    const sql = readFileSync(SEED_MIGRATION, 'utf8');
    expect(sql).toContain('BEGIN;');
    expect(sql).toContain('COMMIT;');
    expect(sql).toContain('ON CONFLICT (id) DO UPDATE');
    expect(sql).toContain('CREATE UNIQUE INDEX IF NOT EXISTS topics_subject_title_uidx');
    expect(sql).toMatch(/'hs-math',\s*'Mathematics',\s*'🧮',\s*'high_school'/);
  });

  it('resolves a local hs-math topic id to the exact canonical UUID in the DB', async () => {
    mockSupabase.db.subjects = mockSupabase.db.subjects.filter((s) => s.id !== 'hs-math');
    mockSupabase.db.topics = mockSupabase.db.topics.filter((t) => t.subject_id !== 'hs-math');
    mockSupabase.db.subjects.push({
      id: 'hs-math',
      name: 'Mathematics',
      icon: '🧮',
      level: 'high_school',
      description: 'KCSE Mathematics (Form 1–4)',
      kicd_ref: 'KICD/MAT/001',
    });
    for (const topic of MATH_TOPICS) {
      mockSupabase.db.topics.push({
        id: canonicalTopicId('hs-math', topic.title),
        subject_id: 'hs-math',
        title: topic.title,
        subtopics: topic.subtopics,
        form_level: 'KCSE Syllabus',
        sort_order: topic.sort_order,
      });
      expect(await resolveTopicId(topic.id, 'hs-math')).toBe(
        canonicalTopicId('hs-math', topic.title),
      );
      expect(await resolveTopicId(topic.title, 'hs-math')).toBe(
        canonicalTopicId('hs-math', topic.title),
      );
    }
  });
});
