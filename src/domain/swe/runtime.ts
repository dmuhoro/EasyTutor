import starter from './packs/swe-foundations-starter.json';
import type { SweChallenge, SweLevel, SwePack } from './schema';
import type { SwePackSource } from './validation';

/**
 * Browser-safe SWE-pack runtime. No `fs`, no Zod: the exact shipped JSON
 * is validated in CI by `validation.ts`, mirroring `src/domain/language/runtime.ts`.
 */
export const SWE_PACK_SOURCES: readonly SwePackSource[] = [
  { file: 'swe-foundations-starter.json', data: starter },
];

export const SWE_SUBJECT_PREFIX = 'UNI-SWE-' as const;

const PACK = starter as unknown as SwePack;

export const getSwePack = (): SwePack => PACK;

/** Challenges for a level. Unknown level fails closed with an empty list. */
export const getSweChallengesForLevel = (level: SweLevel): readonly SweChallenge[] =>
  PACK.units
    .filter((unit) => unit.sweLevel === level)
    .flatMap((unit) => unit.challenges);

/** Challenges for a unit. Unknown unit fails closed with an empty list. */
export const getSweChallengesForUnit = (unitId: string): readonly SweChallenge[] =>
  PACK.units.find((unit) => unit.unitId === unitId)?.challenges ?? [];

/** Single challenge by id. Unknown id fails closed with undefined. */
export const getSweChallengeById = (id: string): SweChallenge | undefined =>
  PACK.units.flatMap((unit) => unit.challenges).find((challenge) => challenge.id === id);

/** Unit id for a challenge. Unknown id fails closed with undefined. */
export const getSweUnitIdForChallenge = (id: string): string | undefined =>
  PACK.units.find((unit) => unit.challenges.some((challenge) => challenge.id === id))?.unitId;

/** Pack-backed unit id for a lexeme. Unknown lexeme fails closed with undefined. */
export const getSweUnitIdForLexeme = (lexemeId: string): string | undefined =>
  PACK.units.find((unit) => unit.challenges.some((challenge) => challenge.lexemeId === lexemeId))?.unitId;

/** Pack-backed challenge id for a lexeme. Unknown lexeme fails closed with undefined. */
export const getSweChallengeIdForLexeme = (lexemeId: string): string | undefined =>
  PACK.units
    .flatMap((unit) => unit.challenges)
    .find((challenge) => challenge.lexemeId === lexemeId)?.id;

/** Pack-backed challenge for a lexeme. Unknown lexeme fails closed with undefined. */
export const getSweChallengeByLexeme = (lexemeId: string): SweChallenge | undefined =>
  PACK.units
    .flatMap((unit) => unit.challenges)
    .find((challenge) => challenge.lexemeId === lexemeId);

/** All lexeme ids in deterministic pack order, for the daily review adapter. */
export const getAllSweLexemeIds = (): readonly string[] =>
  PACK.units.flatMap((unit) => unit.challenges.map((challenge) => challenge.lexemeId));
