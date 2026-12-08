import { z } from 'zod';
import { SwePackSchema, type SwePack } from './schema';

/**
 * Build/CI validation for bundled SWE packs. Imported by CI/tests only,
 * never by the browser runtime (`runtime.ts` carries the shipped data).
 * Mirror of `src/domain/language/validation.ts`.
 */
export interface SwePackSource {
  file: string;
  data: unknown;
}

export interface ValidatedSwePack {
  pack: SwePack;
  sourceFile: string;
}

export interface SwePackValidationResult {
  packs: ValidatedSwePack[];
  errors: Array<{ file: string; errors: z.ZodIssue[] }>;
}

export function validateSwePackSources(
  sources: readonly SwePackSource[],
): SwePackValidationResult {
  const packs: ValidatedSwePack[] = [];
  const errors: SwePackValidationResult['errors'] = [];

  for (const source of sources) {
    const result = SwePackSchema.safeParse(source.data);
    if (result.success) {
      packs.push({ pack: result.data, sourceFile: source.file });
    } else {
      errors.push({ file: source.file, errors: result.error.issues });
    }
  }

  return { packs, errors };
}
