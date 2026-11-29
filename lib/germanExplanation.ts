import { executeWithReliability, type AIProvider } from './ai/reliability';
import type { Challenge } from '../src/domain/language/schema';

/**
 * Optional German explanation. Core practice never depends on this call: every
 * failure path (daily cap, rate limit, offline, empty or invalid answer) returns
 * the validated pack grammar note with an explicit `pack` source.
 *
 * The prompt is grounded in the pack note only. It never claims an official
 * syllabus, retrieved citation, fluency outcome, exam result or visa outcome.
 */

export type GermanExplanationSource = 'ai_hosted' | 'ai_local' | 'ai_cache' | 'pack';

export interface GermanExplanationResult {
  text: string;
  source: GermanExplanationSource;
  provider: AIProvider;
  success: boolean;
  errorCode?: string;
}

const SYSTEM_PROMPT = [
  'You explain German grammar to an A1-B1 learner in one short paragraph.',
  'Use only the supplied pack note and sentence.',
  'Do not claim an official syllabus, a retrieved citation, fluency, exam success or visa outcomes.',
  'If the note is insufficient, say that plainly instead of inventing a rule.',
].join(' ');

const sourceForProvider = (provider: AIProvider): GermanExplanationSource => {
  if (provider === 'hosted_proxy') return 'ai_hosted';
  if (provider === 'local_ollama') return 'ai_local';
  if (provider === 'cache') return 'ai_cache';
  return 'pack';
};

const packFallback = (
  challenge: Challenge,
  provider: AIProvider,
  errorCode?: string,
): GermanExplanationResult => ({
  text: challenge.grammarNote,
  source: 'pack',
  provider,
  success: false,
  ...(errorCode ? { errorCode } : {}),
});

export const requestGermanExplanation = async (
  challenge: Challenge,
  learnerAnswer: string,
  userId?: string,
): Promise<GermanExplanationResult> => {
  try {
    const result = await executeWithReliability<string>(
      SYSTEM_PROMPT,
      [{
        role: 'user',
        content: [
          `Sentence: ${challenge.ttsTextDe ?? challenge.grammarNote}`,
          `Pack grammar note: ${challenge.grammarNote}`,
          `Learner answer: ${learnerAnswer || 'not answered'}`,
          'Explain why the pack note matters here. Use no facts outside these lines.',
        ].join('\n'),
      }],
      {
        timeoutMs: 8000,
        retries: 1,
        fallbackPlaceholder: challenge.grammarNote,
        context: {
          ...(userId ? { userId } : {}),
          feature: 'explanation',
          metadata: { packChallengeId: challenge.id, subjectId: 'sd-german' },
        },
      },
    );

    const explanation = result.data?.trim();
    if (!result.success || !explanation) {
      return packFallback(challenge, result.provider, result.errorCode);
    }

    return {
      text: explanation,
      source: sourceForProvider(result.provider),
      provider: result.provider,
      success: true,
    };
  } catch {
    // A thrown wrapper failure is still a pack answer, never a silent drop.
    return packFallback(challenge, 'placeholder', 'PROVIDER_ERROR');
  }
};
