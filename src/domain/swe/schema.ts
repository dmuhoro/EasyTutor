import { z } from 'zod';

/**
 * SWE-pack contract. This module is imported only by validation/tests —
 * never by the browser runtime — so the drill chunk does not pay for Zod.
 * Structural mirror of `src/domain/language/schema.ts` (B4 spec
 * `sprints/sprint_116_swe_b4_packs_drills.md` §4).
 */
export const SWE_LEVELS = ['FOUNDATIONS', 'INTERMEDIATE', 'APPLIED'] as const;
export const SweLevelSchema = z.enum(SWE_LEVELS);

const BaseChallengeSchema = z.object({
  id: z.string().min(1),
  lexemeId: z.string().min(1),
  sweLevel: SweLevelSchema,
  topicTag: z.string().min(1),
  conceptNote: z.string().min(1),
});

const RecallChallengeSchema = BaseChallengeSchema.extend({
  type: z.literal('recall'),
  promptEn: z.string().min(1),
  targetTokens: z.array(z.string().min(1)).min(2),
  distractorTokens: z.array(z.string().min(1)).default([]),
});

const CodeClozeChallengeSchema = BaseChallengeSchema.extend({
  type: z.literal('code_cloze'),
  promptEn: z.string().min(1),
  codeBefore: z.string(),
  codeAfter: z.string().default(''),
  options: z.array(z.string().min(1)).min(2).max(4),
  correctOption: z.string().min(1),
}).refine((challenge) => challenge.options.includes(challenge.correctOption), {
  message: 'correctOption must be one of options',
  path: ['correctOption'],
});

const ConceptMcqChallengeSchema = BaseChallengeSchema.extend({
  type: z.literal('concept_mcq'),
  questionEn: z.string().min(1),
  options: z.array(z.string().min(1)).min(2).max(4),
  correctIndex: z.number().int().nonnegative(),
}).refine((challenge) => challenge.correctIndex < challenge.options.length, {
  message: 'correctIndex must point at an option',
  path: ['correctIndex'],
});

export const SweChallengeSchema = z.discriminatedUnion('type', [
  RecallChallengeSchema,
  CodeClozeChallengeSchema,
  ConceptMcqChallengeSchema,
]);

export const SwePackSchema = z.object({
  packId: z.string().min(1),
  title: z.string().min(1),
  /** Band/subject scope. Prefix-only here; membership against the B2
   * `swe.ts` subject list is pinned by the seed-drift test, not a literal —
   * SWE spans 12 subjects so a single literal (like `sd-german`) cannot fit. */
  subjectId: z.string().min(1).startsWith('UNI-SWE-'),
  /** DRAFT ONLY until a named human reviews. Never OFFICIAL. */
  source_status: z.enum(['DRAFT']),
  version: z.string().regex(/^\d+\.\d+\.\d+$/, 'version must be semver'),
  provenance: z.string().min(1),
  units: z.array(z.object({
    unitId: z.string().min(1),
    title: z.string().min(1),
    sweLevel: SweLevelSchema,
    challenges: z.array(SweChallengeSchema).min(1),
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

export type SweChallenge = z.infer<typeof SweChallengeSchema>;
export type SwePack = z.infer<typeof SwePackSchema>;
export type SweLevel = z.infer<typeof SweLevelSchema>;
