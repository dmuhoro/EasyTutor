import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LanguagePackSchema, type LanguagePack } from '../../../src/domain/language/schema';

const CANDIDATE_PATH = path.resolve(process.cwd(), 'docs/evidence/S101-A-german-candidate.json');
const RUNTIME_PATH = path.resolve(process.cwd(), 'src/domain/language/runtime.ts');
const MODEL_DIGEST = '8ccf136fdd5298f3ffe2d69862750ea7fb56555fa4d5b18c04e3fa4d82ee09d7';

function loadCandidate(): unknown {
  return JSON.parse(fs.readFileSync(CANDIDATE_PATH, 'utf8'));
}

/** Staging policy: authoritative schema plus the guard that prevents a promotion claim. */
function assertStagedCandidate(value: unknown): LanguagePack {
  const parsed = LanguagePackSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`schema rejected candidate: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`);
  }
  if (parsed.data.source_status !== 'COMMUNITY') {
    throw new Error('a staged candidate must stay COMMUNITY');
  }
  if (!parsed.data.provenance.includes('UNREVIEWED')) {
    throw new Error('provenance must mark the candidate UNREVIEWED');
  }
  if (!parsed.data.provenance.includes(MODEL_DIGEST)) {
    throw new Error('provenance must pin the exact model digest');
  }
  return parsed.data;
}

describe('staged German content candidate (ADR-012)', () => {
  it('passes the authoritative shipped schema and the staging policy', () => {
    const pack = assertStagedCandidate(loadCandidate());
    const challenges = pack.units.flatMap((unit) => unit.challenges);
    expect(challenges).toHaveLength(120);
    expect(pack.units.map((unit) => [unit.cefrLevel, unit.challenges.length])).toEqual([
      ['A1', 40],
      ['A2', 40],
      ['B1', 40],
    ]);
    expect(pack.packId).toBe('de-kfz-generated-candidate');
    expect(pack.provenance).toContain('NOT BYTE-REPRODUCIBLE');
  });

  it('uses deterministic, unique ids derived from the seed ordinal', () => {
    const pack = assertStagedCandidate(loadCandidate());
    const challenges = pack.units.flatMap((unit) => unit.challenges);
    const ids = challenges.map((challenge) => challenge.id);
    expect(new Set(ids).size).toBe(120);
    for (const challenge of challenges) {
      const level = challenge.cefrLevel.toLowerCase();
      expect(challenge.id).toMatch(new RegExp(`^degen-${level}-\\d{3}$`));
      expect(challenge.lexemeId).toMatch(/^lex-degen-.+-\d{3}$/);
    }
    expect(new Set(challenges.map((challenge) => challenge.lexemeId)).size).toBe(120);
  });

  it('is not imported by the shipped drill runtime', () => {
    const runtime = fs.readFileSync(RUNTIME_PATH, 'utf8');
    expect(runtime).not.toContain('S101-A-german-candidate');
    expect(runtime).not.toContain('de-kfz-generated-candidate');
    expect(runtime).toContain('de-a1-b1-workshop.json');
  });

  it('RED CONTROL: duplicate challenge id is rejected by the shipped schema', () => {
    const raw = loadCandidate() as LanguagePack;
    const duplicate = JSON.parse(JSON.stringify(raw)) as LanguagePack;
    duplicate.units[0].challenges[1].id = duplicate.units[0].challenges[0].id;
    expect(LanguagePackSchema.safeParse(duplicate).success).toBe(false);
  });

  it('RED CONTROL: OFFICIAL status is rejected by the staging policy', () => {
    const raw = loadCandidate() as LanguagePack;
    const promoted = JSON.parse(JSON.stringify(raw)) as LanguagePack;
    promoted.source_status = 'OFFICIAL';
    expect(() => assertStagedCandidate(promoted)).toThrow('must stay COMMUNITY');
  });

  it('RED CONTROL: missing provenance is rejected by the shipped schema', () => {
    const raw = loadCandidate() as LanguagePack;
    const noProvenance = JSON.parse(JSON.stringify(raw)) as LanguagePack;
    delete (noProvenance as unknown as Record<string, unknown>).provenance;
    expect(LanguagePackSchema.safeParse(noProvenance).success).toBe(false);
  });

  it('RED CONTROL: a single-token target is rejected by the shipped schema', () => {
    const raw = loadCandidate() as LanguagePack;
    const oneToken = JSON.parse(JSON.stringify(raw)) as LanguagePack;
    const first = oneToken.units[0].challenges[0];
    if (first.type !== 'word_bank') throw new Error('fixture must be a word_bank card');
    first.targetTokens = ['Vorsicht.'];
    expect(LanguagePackSchema.safeParse(oneToken).success).toBe(false);
  });
});
