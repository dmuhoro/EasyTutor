import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CANONICAL_CURRICULUM } from '../../src/knowledge/taxonomies/curriculum';
import { TAXONOMIES, validateCanonicalID } from '../../src/knowledge/taxonomies';
import {
  AUTOMOTIVE_SOURCE_STATUS,
  AUTOMOTIVE_UNITS,
  AUTOMOTIVE_SCHOOL_ID,
  automotiveModulesFor,
  automotiveTopicId,
  automotiveTopics,
  automotiveUnitFor,
} from '../../src/knowledge/taxonomies/automotive';

const SEED_MIGRATION = resolve(
  __dirname,
  '../../supabase/migrations/20261206_automotive_curriculum_seed.sql',
);

describe('automotive curriculum structure', () => {
  it('is present in the UI registry (CANONICAL_CURRICULUM)', () => {
    const school = CANONICAL_CURRICULUM.UNIVERSITY.schools.find((s) => s.id === AUTOMOTIVE_SCHOOL_ID);
    expect(school).toBeDefined();
    expect(school?.title).toBe('School of Automotive Engineering');
    expect(school?.departments.map((d) => d.title)).toEqual(['Core Units', 'Basic Units']);
  });

  it('is present in the validator registry (TAXONOMIES)', () => {
    const school = TAXONOMIES.university.schools.find((s) => s.id === AUTOMOTIVE_SCHOOL_ID);
    expect(school).toBeDefined();
  });

  it('has 16 units: 12 core and 4 basic', () => {
    expect(AUTOMOTIVE_UNITS).toHaveLength(16);
    expect(AUTOMOTIVE_UNITS.filter((u) => u.basic)).toHaveLength(4);
    expect(AUTOMOTIVE_UNITS.filter((u) => !u.basic)).toHaveLength(12);
  });

  it('has unique subject ids and non-empty, unique module titles', () => {
    const ids = AUTOMOTIVE_UNITS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of AUTOMOTIVE_UNITS) {
      expect(unit.modules.length).toBeGreaterThan(0);
      expect(new Set(unit.modules).size).toBe(unit.modules.length);
    }
  });

  it('exposes a DRAFT status so the UI never claims officialdom', () => {
    expect(AUTOMOTIVE_SOURCE_STATUS).toBe('DRAFT');
  });

  it('looks up modules by subject id and refuses non-automotive ids', () => {
    expect(automotiveModulesFor('UNI-AUTO-ENGINE')).toContain('Cooling Systems');
    expect(automotiveModulesFor('UNI-COMP-CS-BSC-DSA')).toEqual([]);
    expect(automotiveUnitFor('UNI-AUTO-ENGINE')?.title).toBe('Engine');
  });

  it('classifies every automotive subject id as university', () => {
    for (const unit of AUTOMOTIVE_UNITS) {
      expect(validateCanonicalID(unit.id, 'university')).toBe(true);
      expect(validateCanonicalID(unit.id, 'high_school')).toBe(false);
    }
  });

  it('derives a real UUID topicId per module, deterministic and unique', () => {
    const ids = new Set<string>();
    for (const unit of AUTOMOTIVE_UNITS) {
      const topics = automotiveTopics(unit.id);
      expect(topics).toHaveLength(unit.modules.length);
      topics.forEach((topic, index) => {
        expect(topic.id).toBe(automotiveTopicId(unit.id, unit.modules[index]));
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
    expect(ids.size).toBe(AUTOMOTIVE_UNITS.reduce((sum, unit) => sum + unit.modules.length, 0));
    expect(automotiveTopics('UNI-COMP-CS-BSC-DSA')).toEqual([]);
  });

  it('seed migration covers every subject, module title and derived topic id (no drift)', () => {
    const sql = readFileSync(SEED_MIGRATION, 'utf8');
    for (const unit of AUTOMOTIVE_UNITS) {
      expect(sql).toContain(`'${unit.id}'`);
      for (const module of unit.modules) {
        expect(sql).toContain(`'${module.replace(/'/g, "''")}'`);
        // The DB row id must equal the id the app derives offline, or the
        // write path passes a real UUID that the FK cannot find.
        expect(sql).toContain(`'${automotiveTopicId(unit.id, module)}'`);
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

  it('library taxonomy offers every automotive unit and module under identical ids/titles', async () => {
    const { SUBJECTS } = await import('../../constants/subjects');
    const { TOPICS } = await import('../../constants/topics');
    for (const unit of AUTOMOTIVE_UNITS) {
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
