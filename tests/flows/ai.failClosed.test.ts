import { beforeEach, describe, expect, it, vi } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';

const mocks = vi.hoisted(() => ({
  executeWithReliability: vi.fn(),
  resolveProviderSelection: vi.fn(),
}));

vi.mock('../../lib/ai/reliability', () => ({
  executeWithReliability: mocks.executeWithReliability,
}));

vi.mock('../../lib/ai/providerResolver', () => ({
  resolveProviderSelection: mocks.resolveProviderSelection,
}));

import { generateExplanation } from '../../lib/ai';
import { generateQuizQuestion } from '../../lib/api';

const failure = {
  success: false,
  data: '',
  provider: 'offline',
  selectedProvider: 'offline',
  latencyMs: 1,
  estimatedCostUsd: 0,
  attemptsUsed: 0,
  error: 'Offline: no model rail is available and no cached answer was found.',
  errorCode: 'OFFLINE',
};

describe('verified AI paths fail closed', () => {
  beforeEach(async () => {
    mocks.executeWithReliability.mockReset();
    mocks.resolveProviderSelection.mockReset();
    mocks.resolveProviderSelection.mockResolvedValue({ provider: 'offline', reason: 'test' });
    await AsyncStorage.clear();
  });

  it('returns no explanation when the reliability wrapper reports failure', async () => {
    mocks.executeWithReliability.mockResolvedValue(failure);

    await expect(
      generateExplanation({ topicTitle: 'Algebra', masteryLevel: 10, subjectId: 'hs-math' }),
    ).resolves.toBeNull();
  });

  it('returns the verified explanation when the wrapper succeeds', async () => {
    mocks.executeWithReliability.mockResolvedValue({
      ...failure,
      success: true,
      data: 'Verified explanation',
      provider: 'hosted_proxy',
      error: undefined,
      errorCode: undefined,
    });

    await expect(
      generateExplanation({ topicTitle: 'Algebra', masteryLevel: 10, subjectId: 'hs-math' }),
    ).resolves.toBe('Verified explanation');
  });

  it('does not return a fabricated quiz question when generation fails with an empty cache', async () => {
    mocks.executeWithReliability.mockResolvedValue({
      ...failure,
      data: { question: '', options: [], correct: 0, explanation: '' },
    });

    const result = await generateQuizQuestion('Math', 'Algebra');

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.length).toBeGreaterThan(0);
      expect('data' in result).toBe(false);
    }
  });

  it('replays a previously validated cached question and labels the source', async () => {
    const cached = {
      question: 'Cached question?',
      options: ['A', 'B', 'C', 'D'],
      correct: 2,
      explanation: 'Because.',
    };
    await AsyncStorage.setItem('easytutor_quiz_cache_v1:Math:Algebra', JSON.stringify([cached]));
    mocks.executeWithReliability.mockResolvedValue({
      ...failure,
      data: { question: '', options: [], correct: 0, explanation: '' },
    });

    const result = await generateQuizQuestion('Math', 'Algebra');

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.question).toBe('Cached question?');
      expect(result.provider).toBe('cache');
    }
  });
});
