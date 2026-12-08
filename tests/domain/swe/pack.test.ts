import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SWE_PACK_SOURCES,
  getAllSweLexemeIds,
  getSweChallengeById,
  getSweChallengesForLevel,
  getSweChallengesForUnit,
  getSwePack,
  getSweUnitIdForChallenge,
} from '../../../src/domain/swe/runtime';
import { SwePackSchema, type SwePack } from '../../../src/domain/swe/schema';
import { validateSwePackSources } from '../../../src/domain/swe/validation';

/**
 * B4 adversarial red controls + fail-closed drill runtime, mirroring
 * `tests/domain/language/pack.test.ts` and `generatedCandidate.test.ts`.
 *
 * Red→green protocol (§6): each RED case first runs against the naive
 * loader (plain JSON.parse — which accepts anything), then must be
 * rejected by `SwePackSchema` / `validateSwePackSources()`.
 */
const CANDIDATE_PATH = join(process.cwd(), 'docs', 'evidence', 'swe-b4-staged-candidate.json');
const RUNTIME_PATH = join(process.cwd(), 'src', 'domain', 'swe', 'runtime.ts');

/** B2 subject ids (spec `sprints/sprint_113_swe_b2_taxonomy_seed.md` §2).
 * Pinned here as plain strings because B2 itself is spec-only; the
 * seed-drift check re-verifies them against merged `swe.ts` once B2 lands. */
const B2_SUBJECT_IDS = [
  'UNI-SWE-PROGRAMMING',
  'UNI-SWE-DSA',
  'UNI-SWE-DATABASES',
  'UNI-SWE-NETWORKS-DISTRIBUTED',
  'UNI-SWE-WEB',
  'UNI-SWE-API-WEB3',
  'UNI-SWE-SE-PRACTICE',
  'UNI-SWE-AI-ML-LLM',
  'UNI-SWE-PROMPT-RAG',
  'UNI-SWE-CLOUD-GIT',
  'UNI-SWE-SECURITY',
  'UNI-SWE-PROJECTS-INTERVIEW',
] as const;

const loadSeedRaw = (): unknown =>
  JSON.parse(readFileSync(join(process.cwd(), 'src', 'domain', 'swe', 'packs', 'swe-foundations-starter.json'), 'utf8'));

/** Staging policy: authoritative schema plus the guard that prevents a promotion claim. */
const assertStagedCandidate = (value: unknown): SwePack => {
  const parsed = SwePackSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`schema rejected candidate: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`);
  }
  if (parsed.data.source_status !== 'DRAFT') {
    throw new Error('a staged candidate must stay DRAFT');
  }
  if (!parsed.data.provenance.includes('UNREVIEWED')) {
    throw new Error('provenance must mark the candidate UNREVIEWED');
  }
  return parsed.data;
};

describe('SWE foundations pack on the B4 validated path', () => {
  it('RED 1: duplicate challenge id across units is rejected by the schema', () => {
    const raw = loadSeedRaw() as SwePack;
    // Naive loader accepts the mutated JSON without complaint.
    const duplicate = JSON.parse(JSON.stringify(raw)) as SwePack;
    duplicate.units[1].challenges[0].id = duplicate.units[0].challenges[0].id;
    expect(() => JSON.parse(JSON.stringify(duplicate))).not.toThrow();
    // Validated path rejects it.
    expect(SwePackSchema.safeParse(duplicate).success).toBe(false);
    const result = validateSwePackSources([{ file: 'dup.json', data: duplicate }]);
    expect(result.packs).toEqual([]);
    expect(result.errors[0].errors.some((issue) => issue.message === 'duplicate challenge id')).toBe(true);
  });

  it('RED 2: duplicate unitId is rejected by the schema', () => {
    const raw = loadSeedRaw() as SwePack;
    const duplicate = JSON.parse(JSON.stringify(raw)) as SwePack;
    duplicate.units[1].unitId = duplicate.units[0].unitId;
    expect(SwePackSchema.safeParse(duplicate).success).toBe(false);
    expect(validateSwePackSources([{ file: 'dup-unit.json', data: duplicate }]).packs).toEqual([]);
  });

  it('RED 3: any source_status but DRAFT (esp. OFFICIAL) is rejected', () => {
    const raw = loadSeedRaw() as SwePack;
    const promoted = JSON.parse(JSON.stringify(raw)) as unknown as Record<string, unknown>;
    promoted.source_status = 'OFFICIAL';
    expect(SwePackSchema.safeParse(promoted).success).toBe(false);
    const community = { ...JSON.parse(JSON.stringify(raw)) as SwePack, source_status: 'COMMUNITY' };
    expect(SwePackSchema.safeParse(community).success).toBe(false);
  });

  it('RED 4: missing or empty provenance is rejected', () => {
    const raw = loadSeedRaw() as SwePack;
    const missing = JSON.parse(JSON.stringify(raw)) as unknown as Record<string, unknown>;
    delete missing.provenance;
    expect(SwePackSchema.safeParse(missing).success).toBe(false);
    const empty = { ...JSON.parse(JSON.stringify(raw)) as SwePack, provenance: '' };
    expect(SwePackSchema.safeParse(empty).success).toBe(false);
  });

  it('RED 5: code-cloze correctOption outside options and out-of-range correctIndex are rejected', () => {
    const raw = loadSeedRaw() as SwePack;
    const badCloze = JSON.parse(JSON.stringify(raw)) as SwePack;
    const cloze = badCloze.units[0].challenges.find((item) => item.type === 'code_cloze');
    if (!cloze || cloze.type !== 'code_cloze') throw new Error('seed must carry a code_cloze card');
    cloze.correctOption = 'not-an-option';
    expect(SwePackSchema.safeParse(badCloze).success).toBe(false);

    const badMcq = JSON.parse(JSON.stringify(raw)) as SwePack;
    const mcq = badMcq.units[0].challenges.find((item) => item.type === 'concept_mcq');
    if (!mcq || mcq.type !== 'concept_mcq') throw new Error('seed must carry a concept_mcq card');
    mcq.correctIndex = 99;
    expect(SwePackSchema.safeParse(badMcq).success).toBe(false);
  });

  it('RED 6: staged candidate passes the staging policy but is NOT imported by the shipped runtime', () => {
    const candidate = assertStagedCandidate(JSON.parse(readFileSync(CANDIDATE_PATH, 'utf8')));
    expect(candidate.packId).toBe('swe-fnd-generated-candidate');
    const runtime = readFileSync(RUNTIME_PATH, 'utf8');
    expect(runtime).not.toContain('swe-b4-staged-candidate');
    expect(runtime).not.toContain('swe-fnd-generated-candidate');
    expect(runtime).toContain('swe-foundations-starter.json');
  });

  it('GREEN 7: seed starter pack validates with zero errors and honest DRAFT provenance', () => {
    const result = validateSwePackSources(SWE_PACK_SOURCES);
    expect(result.errors).toEqual([]);
    expect(result.packs).toHaveLength(1);
    const { pack, sourceFile } = result.packs[0];
    expect(sourceFile).toBe('swe-foundations-starter.json');
    expect(pack.source_status).toBe('DRAFT');
    expect(pack.subjectId.startsWith('UNI-SWE-')).toBe(true);
    expect(pack.provenance).toMatch(/DRAFT/);
    expect(pack.provenance).toMatch(/human review/);
    expect(pack.provenance).toMatch(/not an official/i);
    expect(pack.source_status).not.toBe('OFFICIAL');
  });

  it('seed topicTags attribute B2 subjects as plain strings (seed-drift pin)', () => {
    const pack = getSwePack();
    for (const unit of pack.units) {
      for (const challenge of unit.challenges) {
        const subject = challenge.topicTag.split(':')[0];
        expect(B2_SUBJECT_IDS as readonly string[]).toContain(subject);
      }
    }
  });

  it('keeps IDs unique and deterministic for the review adapter', () => {
    const pack = getSwePack();
    const challengeIds = pack.units.flatMap((unit) => unit.challenges.map((item) => item.id));
    expect(new Set(challengeIds).size).toBe(challengeIds.length);
    expect(new Set(pack.units.map((unit) => unit.unitId)).size).toBe(pack.units.length);
    expect(getAllSweLexemeIds()).toHaveLength(challengeIds.length);
    expect(new Set(getAllSweLexemeIds()).size).toBe(getAllSweLexemeIds().length);
  });

  it('fails closed for unknown levels, units and challenge IDs', () => {
    expect(getSweChallengesForUnit('missing-unit')).toEqual([]);
    expect(getSweChallengeById('missing-challenge')).toBeUndefined();
    expect(getSweUnitIdForChallenge('missing-challenge')).toBeUndefined();
    expect(getAllSweLexemeIds()).not.toContain('missing-lexeme');
  });

  it('exposes all three deterministic challenge kinds for the drill', () => {
    const pack = getSwePack();
    const types = new Set(pack.units.flatMap((unit) => unit.challenges.map((item) => item.type)));
    expect([...types].sort()).toEqual(['code_cloze', 'concept_mcq', 'recall']);
    expect(getSweChallengesForLevel('FOUNDATIONS').length).toBeGreaterThan(0);
  });

  it('does not import Node fs or path into the browser runtime', () => {
    const source = readFileSync(RUNTIME_PATH, 'utf8');
    expect(source).not.toMatch(/from\s+['"](fs|node:fs|path|node:path)['"]/);
    expect(source).not.toMatch(/from\s+['"]zod['"]/);
  });

  it('rejects malformed packs at the validation boundary', () => {
    const malformed = validateSwePackSources([{ file: 'bad.json', data: { packId: 'x' } }]);
    expect(malformed.packs).toEqual([]);
    expect(malformed.errors[0].file).toBe('bad.json');
  });
});
