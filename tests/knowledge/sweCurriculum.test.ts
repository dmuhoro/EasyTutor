import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CANONICAL_CURRICULUM } from '../../src/knowledge/taxonomies/curriculum';
import { TAXONOMIES, validateCanonicalID } from '../../src/knowledge/taxonomies';
import {
  SWE_SOURCE_STATUS,
  SWE_UNITS,
  SWE_SCHOOL_ID,
  sweModulesFor,
  sweTopicId,
  sweTopics,
  sweUnitFor,
} from '../../src/knowledge/taxonomies/swe';

const SEED_MIGRATION = resolve(__dirname, '../../supabase/migrations/20261208_swe_curriculum_seed.sql');

describe('swe curriculum structure', () => {
  it('is present in the UI registry (CANONICAL_CURRICULUM)', () => {
    const school = CANONICAL_CURRICULUM.UNIVERSITY.schools.find((s) => s.id === SWE_SCHOOL_ID);
    expect(school).toBeDefined();
    expect(school?.title).toBe('School of Software Engineering');
    expect(school?.departments.map((d) => d.title)).toEqual([
      'Foundations',
      'Core Engineering',
      'Applied Practice',
    ]);
  });

  it('is present in the validator registry (TAXONOMIES)', () => {
    const school = TAXONOMIES.university.schools.find((s) => s.id === SWE_SCHOOL_ID);
    expect(school).toBeDefined();
  });

  it('has 12 units: 3 foundation and 9 core/applied', () => {
    expect(SWE_UNITS).toHaveLength(12);
    expect(SWE_UNITS.filter((u) => u.basic)).toHaveLength(3);
    expect(SWE_UNITS.filter((u) => !u.basic)).toHaveLength(9);
  });

  it('has unique subject ids and non-empty, unique module titles', () => {
    const ids = SWE_UNITS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of SWE_UNITS) {
      expect(unit.modules.length).toBeGreaterThan(0);
      expect(new Set(unit.modules).size).toBe(unit.modules.length);
    }
  });

  it('exposes a DRAFT status so the UI never claims officialdom', () => {
    expect(SWE_SOURCE_STATUS).toBe('DRAFT');
  });

  it('looks up modules by subject id and refuses non-SWE ids', () => {
    expect(sweModulesFor('UNI-SWE-WEB')).toContain('Backend Web Development');
    expect(sweModulesFor('UNI-AUTO-ENGINE')).toEqual([]);
    expect(sweUnitFor('UNI-SWE-DSA')?.title).toBe('Data Structures and Algorithms');
  });

  it('classifies every SWE subject id as university', () => {
    for (const unit of SWE_UNITS) {
      expect(validateCanonicalID(unit.id, 'university')).toBe(true);
      expect(validateCanonicalID(unit.id, 'high_school')).toBe(false);
    }
  });

  it('derives a real UUID topicId per module, deterministic and unique', () => {
    const ids = new Set<string>();
    for (const unit of SWE_UNITS) {
      const topics = sweTopics(unit.id);
      expect(topics).toHaveLength(unit.modules.length);
      topics.forEach((topic, index) => {
        expect(topic.id).toBe(sweTopicId(unit.id, unit.modules[index]));
        expect(topic.id).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        );
        expect(topic.title).toBe(unit.modules[index]);
        expect(topic.subject_id).toBe(unit.id);
        expect(topic.sort_order).toBe(index + 1);
        ids.add(topic.id);
      });
    }
    // No topic id collision across the whole school.
    expect(ids.size).toBe(SWE_UNITS.reduce((sum, unit) => sum + unit.modules.length, 0));
    expect(sweTopics('UNI-AUTO-ENGINE')).toEqual([]);
  });

  it('seed migration covers every subject, module title and derived topic id (no drift)', () => {
    const sql = readFileSync(SEED_MIGRATION, 'utf8');
    for (const unit of SWE_UNITS) {
      expect(sql).toContain(`'${unit.id}'`);
      for (const module of unit.modules) {
        expect(sql).toContain(`'${module.replace(/'/g, "''")}'`);
        // The DB row id must equal the id the app derives offline, or the
        // write path passes a real UUID that the FK cannot find.
        expect(sql).toContain(`'${sweTopicId(unit.id, module)}'`);
      }
    }
  });

  it('seed migration is transactional and idempotent by construction', () => {
    const sql = readFileSync(SEED_MIGRATION, 'utf8');
    expect(sql).toContain('BEGIN;');
    expect(sql).toContain('COMMIT;');
    expect(sql).toContain('ON CONFLICT (id) DO UPDATE');
    expect(sql).toContain('CREATE UNIQUE INDEX IF NOT EXISTS topics_subject_title_uidx');
  });

  it('library taxonomy offers every SWE unit and module under identical ids/titles', async () => {
    const { SUBJECTS } = await import('../../constants/subjects');
    const { TOPICS } = await import('../../constants/topics');
    for (const unit of SWE_UNITS) {
      const subject = SUBJECTS.find((s) => s.id === unit.id);
      expect(subject).toBeDefined();
      expect(subject?.name).toBe(unit.title);
      const topics = TOPICS.filter((t) => t.subject_id === unit.id).sort(
        (a, b) => a.sort_order - b.sort_order,
      );
      expect(topics.map((t) => t.title)).toEqual([...unit.modules]);
    }
  });
});
