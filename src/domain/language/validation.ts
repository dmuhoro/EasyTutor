import { z } from 'zod';
import { LanguagePackSchema, type LanguagePack } from './schema';

/**
 * Build/CI validation for bundled language packs. Never imported by the
 * browser runtime (`runtime.ts` carries the shipped data).
 */
export interface LanguagePackSource {
  file: string;
  data: unknown;
}

export interface ValidatedLanguagePack {
  pack: LanguagePack;
  sourceFile: string;
}

export interface LanguagePackValidationResult {
  packs: ValidatedLanguagePack[];
  errors: Array<{ file: string; errors: z.ZodIssue[] }>;
}

export function validateLanguagePackSources(
  sources: readonly LanguagePackSource[],
): LanguagePackValidationResult {
  const packs: ValidatedLanguagePack[] = [];
  const errors: LanguagePackValidationResult['errors'] = [];

  for (const source of sources) {
    const result = LanguagePackSchema.safeParse(source.data);
    if (result.success) {
      packs.push({ pack: result.data, sourceFile: source.file });
    } else {
      errors.push({ file: source.file, errors: result.error.issues });
    }
  }

  return { packs, errors };
}
