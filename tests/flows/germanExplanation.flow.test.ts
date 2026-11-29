import { beforeEach, describe, expect, it, vi } from 'vitest';
import { requestGermanExplanation } from '../../lib/germanExplanation';
import type { AIProvider, ReliabilityResult } from '../../lib/ai/reliability';
import { getChallengeById } from '../../src/domain/language/runtime';

const fx = vi.hoisted(() => ({
  execute: vi.fn((..._args: unknown[]) => Promise.resolve({} as unknown)),
}));

vi.mock('../../lib/ai/reliability', () => ({
  executeWithReliability: (...args: unknown[]) => fx.execute(...args),
}));

const challenge = getChallengeById('de-a1-001');
if (!challenge) throw new Error('German pack challenge de-a1-001 is missing');

const resultFor = (
  overrides: Partial<ReliabilityResult<string>> = {},
): ReliabilityResult<string> => ({
  success: true,
  data: 'The greeting is fixed.',
  provider: 'hosted_proxy',
  selectedProvider: 'hosted_proxy',
  latencyMs: 12,
  estimatedCostUsd: 0,
  attemptsUsed: 1,
  ...overrides,
});

describe('Optional German AI explanation on the reliability path', () => {
  beforeEach(() => {
    fx.execute.mockReset();
  });

  it('grounds the prompt in the pack note and labels a hosted answer by its real rail', async () => {
    fx.execute.mockResolvedValue(resultFor({ data: '  The greeting is fixed.  ' }));

    const result = await requestGermanExplanation(challenge, 'Guten Tag.', 'learner-1');

    expect(result).toEqual(expect.objectContaining({
      success: true,
      source: 'ai_hosted',
      provider: 'hosted_proxy',
      text: 'The greeting is fixed.',
    }));
    const [systemPrompt, messages, config] = fx.execute.mock.calls[0] as [
      string,
      Array<{ role: string; content: string }>,
      { fallbackPlaceholder: string; context: Record<string, unknown>; retries: number },
    ];
    expect(systemPrompt).toContain('Use only the supplied pack note and sentence');
    expect(systemPrompt).toContain('Do not claim an official syllabus');
    expect(messages[0].content).toContain(challenge.grammarNote);
    expect(messages[0].content).toContain('Learner answer: Guten Tag.');
    expect(config.fallbackPlaceholder).toBe(challenge.grammarNote);
    expect(config.context).toEqual(expect.objectContaining({ feature: 'explanation', userId: 'learner-1' }));
    expect(config.retries).toBe(1);
  });

  it('maps every real rail to the source the learner sees', async () => {
    const cases: Array<[AIProvider, string]> = [
      ['local_ollama', 'ai_local'],
      ['cache', 'ai_cache'],
    ];
    for (const [provider, source] of cases) {
      fx.execute.mockResolvedValueOnce(resultFor({ provider, data: 'Grounded note.' }));
      const result = await requestGermanExplanation(challenge, 'Guten Tag.');
      expect(result.source).toBe(source);
      expect(result.provider).toBe(provider);
    }
  });

  it('fails closed to the pack note on daily-limit, rate-limit and offline results', async () => {
    for (const errorCode of ['DAILY_LIMIT', 'RATE_LIMITED', 'OFFLINE']) {
      fx.execute.mockResolvedValueOnce(resultFor({
        success: false,
        data: '',
        provider: 'placeholder',
        errorCode,
      }));
      const result = await requestGermanExplanation(challenge, 'Guten Tag.');
      expect(result).toEqual(expect.objectContaining({
        success: false,
        source: 'pack',
        provider: 'placeholder',
        text: challenge.grammarNote,
        errorCode,
      }));
    }
  });

  it('falls back on an empty answer or a thrown wrapper failure', async () => {
    fx.execute.mockResolvedValueOnce(resultFor({ data: '   ' }));
    expect(await requestGermanExplanation(challenge, '')).toEqual(expect.objectContaining({
      source: 'pack',
      text: challenge.grammarNote,
    }));

    fx.execute.mockRejectedValueOnce(new Error('raw network detail'));
    const thrown = await requestGermanExplanation(challenge, '');
    expect(thrown).toEqual(expect.objectContaining({
      source: 'pack',
      text: challenge.grammarNote,
      errorCode: 'PROVIDER_ERROR',
    }));
    expect(thrown.text).not.toContain('raw network detail');
  });
});
