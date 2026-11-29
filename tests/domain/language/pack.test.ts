import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getSubjectById } from '../../../constants/subjects';
import { TOPICS } from '../../../constants/topics';
import { SUBJECTS_LIST } from '../../../lib/subjects';
import {
  GERMAN_SUBJECT_ID,
  LANGUAGE_PACK_SOURCES,
  getChallengeById,
  getChallengesForLevel,
  getChallengesForUnit,
  getAllLexemeIds,
  getGermanPack,
} from '../../../src/domain/language/runtime';
import { validateLanguagePackSources } from '../../../src/domain/language/validation';

describe('German language pack on the real subject path', () => {
  it('registers German as a self-directed subject with reachable topics', () => {
    const subject = getSubjectById(GERMAN_SUBJECT_ID);
    expect(subject?.level).toBe('self_directed');
    expect(SUBJECTS_LIST.find((entry) => entry.id === GERMAN_SUBJECT_ID)?.topics.length)
      .toBeGreaterThan(0);
    expect(TOPICS.filter((topic) => topic.subject_id === GERMAN_SUBJECT_ID).map((topic) => topic.id))
      .toContain('sd-german:a1-workshop');
  });

  it('validates the exact shipped pack with zero errors and honest provenance', () => {
    const result = validateLanguagePackSources(LANGUAGE_PACK_SOURCES);
    expect(result.errors).toEqual([]);
    expect(result.packs).toHaveLength(1);
    const { pack, sourceFile } = result.packs[0];
    expect(sourceFile).toBe('de-a1-b1-workshop.json');
    expect(pack.subjectId).toBe(GERMAN_SUBJECT_ID);
    expect(pack.targetLanguage).toBe('de');
    expect(pack.source_status).toBe('COMMUNITY');
    expect(pack.provenance).toMatch(/Not an official/);
  });

  it('keeps IDs unique and deterministic for the review adapter', () => {
    const pack = getGermanPack();
    const challengeIds = pack.units.flatMap((unit) => unit.challenges.map((item) => item.id));
    expect(new Set(challengeIds).size).toBe(challengeIds.length);
    expect(new Set(pack.units.map((unit) => unit.unitId)).size).toBe(pack.units.length);
    expect(getAllLexemeIds()).toHaveLength(challengeIds.length);
    expect(new Set(getAllLexemeIds()).size).toBe(getAllLexemeIds().length);
  });

  it('fails closed for unknown levels, units and challenge IDs', () => {
    expect(getChallengesForUnit('missing-unit')).toEqual([]);
    expect(getChallengeById('missing-challenge')).toBeUndefined();
    expect(getAllLexemeIds()).not.toContain('missing-lexeme');
  });

  it('exposes all three deterministic challenge kinds for the drill', () => {
    const pack = getGermanPack();
    const types = new Set(pack.units.flatMap((unit) => unit.challenges.map((item) => item.type)));
    expect([...types].sort()).toEqual(['article_cloze', 'context_mcq', 'word_bank']);
    expect(getChallengesForLevel('A1').length).toBeGreaterThan(0);
    expect(getChallengesForLevel('B1').length).toBeGreaterThan(0);
  });

  it('does not import Node fs or path into the browser runtime', () => {
    const source = readFileSync(
      join(process.cwd(), 'src', 'domain', 'language', 'runtime.ts'),
      'utf8',
    );
    expect(source).not.toMatch(/from\s+['"](fs|node:fs|path|node:path)['"]/);
  });

  it('rejects malformed and duplicated packs at the validation boundary', () => {
    const malformed = validateLanguagePackSources([{ file: 'bad.json', data: { packId: 'x' } }]);
    expect(malformed.packs).toEqual([]);
    expect(malformed.errors[0].file).toBe('bad.json');

    const pack = getGermanPack();
    const duplicate = validateLanguagePackSources([{
      file: 'duplicate.json',
      data: {
        ...pack,
        units: [{
          ...pack.units[0],
          challenges: [pack.units[0].challenges[0], pack.units[0].challenges[0]],
        }],
      },
    }]);
    expect(duplicate.packs).toEqual([]);
    expect(duplicate.errors[0].errors.some((issue) => issue.message === 'duplicate challenge id'))
      .toBe(true);
  });
});
