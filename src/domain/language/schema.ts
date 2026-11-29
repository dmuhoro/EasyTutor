import { z } from 'zod';

/**
 * Language-pack contract. This module is imported only by validation/tests —
 * never by the browser runtime — so the login chunk does not pay for Zod.
 * Mirrors `lib/curriculum/schema.ts` + `runtimeValidation.ts` separation.
 */
export const CEFR_LEVELS = ['A1', 'A2', 'B1', 'B2'] as const;
export const CefrLevelSchema = z.enum(CEFR_LEVELS);

const BaseChallengeSchema = z.object({
  id: z.string().min(1),
  lexemeId: z.string().min(1),
  cefrLevel: CefrLevelSchema,
  topicTag: z.string().min(1),
  grammarNote: z.string().min(1),
  ttsTextDe: z.string().min(1).optional(),
});

const WordBankChallengeSchema = BaseChallengeSchema.extend({
  type: z.literal('word_bank'),
  promptEn: z.string().min(1),
  targetTokens: z.array(z.string().min(1)).min(2),
  distractorTokens: z.array(z.string().min(1)).default([]),
});

const ArticleClozeChallengeSchema = BaseChallengeSchema.extend({
  type: z.literal('article_cloze'),
  sentenceBefore: z.string(),
  sentenceAfter: z.string().min(1),
  translationEn: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(4),
  correctOption: z.string().min(1),
}).refine((challenge) => challenge.options.includes(challenge.correctOption), {
  message: 'correctOption must be one of options',
  path: ['correctOption'],
});

const ContextMcqChallengeSchema = BaseChallengeSchema.extend({
  type: z.literal('context_mcq'),
  contextDe: z.string().min(1),
  questionEn: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(4),
  correctIndex: z.number().int().nonnegative(),
}).refine((challenge) => challenge.correctIndex < challenge.options.length, {
  message: 'correctIndex must point at an option',
  path: ['correctIndex'],
});

export const ChallengeSchema = z.discriminatedUnion('type', [
  WordBankChallengeSchema,
  ArticleClozeChallengeSchema,
  ContextMcqChallengeSchema,
]);

export const LanguagePackSchema = z.object({
  packId: z.string().min(1),
  title: z.string().min(1),
  targetLanguage: z.literal('de'),
  subjectId: z.literal('sd-german'),
  source_status: z.enum(['OFFICIAL', 'COMMUNITY', 'DRAFT']),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'version must be semver'),
  provenance: z.string().min(1),
  units: z.array(z.object({
    unitId: z.string().min(1),
    title: z.string().min(1),
    cefrLevel: CefrLevelSchema,
    challenges: z.array(ChallengeSchema).min(1),
  })).min(1),
}).superRefine((pack, ctx) => {
  const ids = new Set<string>();
  const unitIds = new Set<string>();
  pack.units.forEach((unit, unitIndex) => {
    if (unitIds.has(unit.unitId)) {
      ctx.addIssue({ code: 'custom', path: ['units', unitIndex, 'unitId'], message: 'duplicate unitId' });
    }
    unitIds.add(unit.unitId);
    unit.challenges.forEach((challenge, challengeIndex) => {
      if (ids.has(challenge.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['units', unitIndex, 'challenges', challengeIndex, 'id'],
          message: 'duplicate challenge id',
        });
      }
      ids.add(challenge.id);
    });
  });
});

export type Challenge = z.infer<typeof ChallengeSchema>;
export type LanguagePack = z.infer<typeof LanguagePackSchema>;
export type CefrLevel = z.infer<typeof CefrLevelSchema>;
