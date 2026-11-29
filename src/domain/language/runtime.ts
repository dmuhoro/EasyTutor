import deWorkshop from './packs/de-a1-b1-workshop.json';
import type { CefrLevel, Challenge, LanguagePack } from './schema';
import type { LanguagePackSource } from './validation';

/**
 * Browser-safe language-pack runtime. No `fs`, no Zod: the exact shipped JSON
 * is validated in CI by `validation.ts`, mirroring `lib/curriculum/runtime.ts`.
 */
export const LANGUAGE_PACK_SOURCES: readonly LanguagePackSource[] = [
  { file: 'de-a1-b1-workshop.json', data: deWorkshop },
];

export const GERMAN_SUBJECT_ID = 'sd-german' as const;

const PACK = deWorkshop as LanguagePack;

export const getGermanPack = (): LanguagePack => PACK;

/** Challenges for a CEFR level. Unknown level fails closed with an empty list. */
export const getChallengesForLevel = (level: CefrLevel): readonly Challenge[] =>
  PACK.units
    .filter((unit) => unit.cefrLevel === level)
    .flatMap((unit) => unit.challenges);

/** Challenges for a unit. Unknown unit fails closed with an empty list. */
export const getChallengesForUnit = (unitId: string): readonly Challenge[] =>
  PACK.units.find((unit) => unit.unitId === unitId)?.challenges ?? [];

/** Single challenge by id. Unknown id fails closed with undefined. */
export const getChallengeById = (id: string): Challenge | undefined =>
  PACK.units.flatMap((unit) => unit.challenges).find((challenge) => challenge.id === id);

/** Unit id for a challenge. Unknown id fails closed with undefined. */
export const getUnitIdForChallenge = (id: string): string | undefined =>
  PACK.units.find((unit) => unit.challenges.some((challenge) => challenge.id === id))?.unitId;

/** Pack-backed unit id for a lexeme. Unknown lexeme fails closed with undefined. */
export const getUnitIdForLexeme = (lexemeId: string): string | undefined =>
  PACK.units.find((unit) => unit.challenges.some((challenge) => challenge.lexemeId === lexemeId))?.unitId;

/** Pack-backed challenge id for a lexeme. Unknown lexeme fails closed with undefined. */
export const getChallengeIdForLexeme = (lexemeId: string): string | undefined =>
  PACK.units
    .flatMap((unit) => unit.challenges)
    .find((challenge) => challenge.lexemeId === lexemeId)?.id;

/** Pack-backed challenge for a lexeme. Unknown lexeme fails closed with undefined. */
export const getChallengeByLexeme = (lexemeId: string): Challenge | undefined =>
  PACK.units
    .flatMap((unit) => unit.challenges)
    .find((challenge) => challenge.lexemeId === lexemeId);

/** All lexeme ids in deterministic pack order, for the daily review adapter. */
export const getAllLexemeIds = (): readonly string[] =>
  PACK.units.flatMap((unit) => unit.challenges.map((challenge) => challenge.lexemeId));
