import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CANONICAL_CURRICULUM } from '../../src/knowledge/taxonomies/curriculum';
import { TAXONOMIES, validateCanonicalID } from '../../src/knowledge/taxonomies';
import {
  IMT_SCHOOL_ID,
  IND_DOMAIN_ID,
  MECHATRONICS_SOURCE_STATUS,
  MECHATRONICS_UNITS,
  mechatronicsModulesFor,
  mechatronicsTopicId,
  mechatronicsTopics,
  mechatronicsUnitFor,
  mechatronicsUnitForTitle,
} from '../../src/knowledge/taxonomies/mechatronics';
import {
  DOMAIN_EDGES,
  DOMAIN_NODES,
  industrialistDomainPath,
  industrialistHasCycle,
  industrialistPrerequisitesOf,
} from '../../src/domain/industrialist/graph';

describe('mechatronics curriculum structure (Sprint A)', () => {
  it('is present in the UI registry (CANONICAL_CURRICULUM)', () => {
    const school = CANONICAL_CURRICULUM.UNIVERSITY.schools.find((s) => s.id === IMT_SCHOOL_ID);
    expect(school).toBeDefined();
    expect(school?.title).toBe('School of Mechatronics');
    expect(school?.departments.map((d) => d.title)).toEqual(['Diploma (TVET)', 'Degree']);
    const domain = CANONICAL_CURRICULUM.KNOWLEDGE_EXPLORER.domains.find(
      (d) => d.id === IND_DOMAIN_ID,
    );
    expect(domain).toBeDefined();
    expect(domain?.title).toBe('Industrial Mechatronics');
    expect(domain?.paths).toHaveLength(4);
  });

  it('is present in the validator registry (TAXONOMIES)', () => {
    const school = TAXONOMIES.university.schools.find((s) => s.id === IMT_SCHOOL_ID);
    expect(school).toBeDefined();
    const domain = TAXONOMIES.knowledge_explorer.domains.find((d) => d.id === IND_DOMAIN_ID);
    expect(domain).toBeDefined();
  });

  it('has 15 units: 7 diploma, 4 degree, 4 postgrad', () => {
    expect(MECHATRONICS_UNITS).toHaveLength(15);
    expect(MECHATRONICS_UNITS.filter((u) => u.tier === 'diploma')).toHaveLength(7);
    expect(MECHATRONICS_UNITS.filter((u) => u.tier === 'degree')).toHaveLength(4);
    expect(MECHATRONICS_UNITS.filter((u) => u.tier === 'postgrad')).toHaveLength(4);
  });

  it('has unique subject ids and non-empty, unique module titles', () => {
    const ids = MECHATRONICS_UNITS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const unit of MECHATRONICS_UNITS) {
      expect(unit.modules.length).toBeGreaterThan(0);
      expect(new Set(unit.modules).size).toBe(unit.modules.length);
    }
  });

  it('tags every unit with a tier and a shared DomainNodeId', () => {
    for (const unit of MECHATRONICS_UNITS) {
      expect(['diploma', 'degree', 'postgrad']).toContain(unit.tier);
      expect([...DOMAIN_NODES]).toContain(unit.domainNode);
    }
    // Every domain node is exercised by at least one unit.
    for (const node of DOMAIN_NODES) {
      expect(MECHATRONICS_UNITS.some((u) => u.domainNode === node)).toBe(true);
    }
  });

  it('exposes a DRAFT status so the UI never claims officialdom', () => {
    expect(MECHATRONICS_SOURCE_STATUS).toBe('DRAFT');
  });

  it('looks up modules by subject id and refuses non-mechatronics ids', () => {
    expect(mechatronicsModulesFor('UNI-IMT-DIP-PLC')).toContain('Ladder Logic Fundamentals');
    expect(mechatronicsModulesFor('UNI-SWE-WEB')).toEqual([]);
    expect(mechatronicsUnitFor('KE-IND-IIOT')?.tier).toBe('postgrad');
  });

  it('resolves units by exact title and refuses anything else (Sprint F)', () => {
    expect(mechatronicsUnitForTitle('Smart Manufacturing')?.id).toBe('KE-IND-SMART-MFG');
    expect(mechatronicsUnitForTitle('PLC Control Systems')?.domainNode).toBe('factory_ops');
    expect(mechatronicsUnitForTitle('Quantum Computing Basics')).toBeUndefined();
    expect(mechatronicsUnitForTitle('smart manufacturing')).toBeUndefined();
    expect(mechatronicsUnitForTitle(null)).toBeUndefined();
  });

  it('classifies IMT subjects as university-only and IND as knowledge-explorer-only', () => {
    for (const unit of MECHATRONICS_UNITS.filter((u) => u.id.startsWith('UNI-IMT-'))) {
      expect(validateCanonicalID(unit.id, 'university')).toBe(true);
      expect(validateCanonicalID(unit.id, 'knowledge_explorer')).toBe(false);
      expect(validateCanonicalID(unit.id, 'high_school')).toBe(false);
    }
    for (const unit of MECHATRONICS_UNITS.filter((u) => u.id.startsWith('KE-IND-'))) {
      expect(validateCanonicalID(unit.id, 'knowledge_explorer')).toBe(true);
      expect(validateCanonicalID(unit.id, 'university')).toBe(false);
    }
  });

  it('derives a real deterministic UUID topicId per module, unique across the corpus', () => {
    const ids = new Set<string>();
    for (const unit of MECHATRONICS_UNITS) {
      const topics = mechatronicsTopics(unit.id);
      expect(topics).toHaveLength(unit.modules.length);
      topics.forEach((topic, index) => {
        expect(topic.id).toBe(mechatronicsTopicId(unit.id, unit.modules[index]));
        expect(topic.id).toMatch(
          /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
        );
        expect(topic.title).toBe(unit.modules[index]);
        expect(topic.subject_id).toBe(unit.id);
        expect(topic.sort_order).toBe(index + 1);
        ids.add(topic.id);
      });
    }
    // No topic id collision across the whole corpus.
    expect(ids.size).toBe(MECHATRONICS_UNITS.reduce((sum, unit) => sum + unit.modules.length, 0));
    expect(mechatronicsTopics('UNI-SWE-WEB')).toEqual([]);
    // Deterministic: same seed, same id, every run.
    expect(mechatronicsTopicId('UNI-IMT-DIP-PLC', 'Ladder Logic Fundamentals')).toBe(
      mechatronicsTopicId('UNI-IMT-DIP-PLC', 'Ladder Logic Fundamentals'),
    );
  });

  it('library taxonomy offers every unit and module under identical ids/titles', async () => {
    const { SUBJECTS } = await import('../../constants/subjects');
    const { TOPICS } = await import('../../constants/topics');
    for (const unit of MECHATRONICS_UNITS) {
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

describe('mechatronics seed migration lockstep (Sprint B)', () => {
  const SEED_MIGRATION = resolve(
    __dirname,
    '../../supabase/migrations/20261210_mechatronics_curriculum_seed.sql',
  );

  it('seed migration covers every subject, module title and derived topic id (no drift)', () => {
    const sql = readFileSync(SEED_MIGRATION, 'utf8');
    for (const unit of MECHATRONICS_UNITS) {
      expect(sql).toContain(`'${unit.id}'`);
      expect(sql).toContain(`'${unit.title}'`);
      for (const module of unit.modules) {
        expect(sql).toContain(`'${module.replace(/'/g, "''")}'`);
        // The DB row id must equal the id the app derives offline, or the
        // write path passes a real UUID that the FK cannot find.
        expect(sql).toContain(`'${mechatronicsTopicId(unit.id, module)}'`);
      }
    }
    // Seed constants pinned by the plan: kicd_ref, level, form_level.
    expect(sql).toContain(`'UNI-IMT'`);
    expect(sql).toContain(`'university'`);
    expect(sql).toContain(`'DRAFT'`);
  });

  it('seed migration is transactional and idempotent by construction', () => {
    const sql = readFileSync(SEED_MIGRATION, 'utf8');
    expect(sql).toContain('BEGIN;');
    expect(sql).toContain('COMMIT;');
    expect(sql).toContain('ON CONFLICT (id) DO UPDATE');
    expect(sql).toContain('CREATE UNIQUE INDEX IF NOT EXISTS topics_subject_title_uidx');
  });
});

describe('industrialist domain graph (Sprint A)', () => {
  it('accepts the canonical 4-node DAG (no cycle)', () => {
    expect(DOMAIN_NODES).toHaveLength(4);
    expect(industrialistHasCycle()).toBe(false);
    expect(industrialistHasCycle(DOMAIN_EDGES)).toBe(false);
  });

  it('rejects a cyclic fixture through the same engine', () => {
    const cyclic = [
      ...DOMAIN_EDGES,
      { from: 'enterprise_capital', to: 'cyber_physical' },
    ];
    expect(industrialistHasCycle(cyclic)).toBe(true);
  });

  it('resolves direct prerequisites along the chain', () => {
    expect(industrialistPrerequisitesOf('machine_cell')).toEqual(['cyber_physical']);
    expect(industrialistPrerequisitesOf('cyber_physical')).toEqual([]);
  });

  it('returns the ordered root-to-node path for every node (Sprint F)', () => {
    expect(industrialistDomainPath('cyber_physical')).toEqual(['cyber_physical']);
    expect(industrialistDomainPath('machine_cell')).toEqual(['cyber_physical', 'machine_cell']);
    expect(industrialistDomainPath('factory_ops')).toEqual([
      'cyber_physical',
      'machine_cell',
      'factory_ops',
    ]);
    expect(industrialistDomainPath('enterprise_capital')).toEqual([
      'cyber_physical',
      'machine_cell',
      'factory_ops',
      'enterprise_capital',
    ]);
    // Deterministic: same node, same path, every run.
    expect(industrialistDomainPath('enterprise_capital')).toEqual(
      industrialistDomainPath('enterprise_capital'),
    );
  });
});
