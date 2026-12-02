/**
 * G-28 — the live quiz engine must start at the learner's real mastery level.
 *
 * Before this fix `masteryLevel` was initialised to 50 and `setMasteryLevel`
 * was never called, so every quiz started at "medium" regardless of the
 * learner's stored mastery. This mounts the real component and asserts the
 * first `getQuizBatch` request carries the difficulty derived from the stored
 * mastery record.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';

const { getQuizBatch } = vi.hoisted(() => ({
  getQuizBatch: vi.fn(async (_params: {
    topicId: string;
    topicTitle: string;
    subjectId: string;
    difficulty: string;
    count: number;
  }) => [] as unknown[]),
}));

vi.mock('../../store/authStore', () => ({
  useAuthStore: () => ({ user: { id: 'user-1' } }),
}));
vi.mock('../../store/roadmapStore', () => ({
  useRoadmapStore: () => ({ subjectId: 'hs-math', topicId: 'algebra' }),
}));
vi.mock('../../lib/mastery', () => ({
  // 90% mastery must resolve to the "hard" difficulty band.
  getTopicMastery: vi.fn(async () => ({ mastery_percent: 90 })),
}));
vi.mock('../../lib/quizProvider', () => ({
  getQuizBatch,
  preloadNextBatch: vi.fn(async () => {}),
}));
vi.mock('../../lib/ai', () => ({ generateExplanation: vi.fn(async () => '') }));
vi.mock('../../lib/habits', () => ({ updateStreak: vi.fn(async () => {}) }));
vi.mock('../../lib/haptics', () => ({ impactAsync: vi.fn() }));
vi.mock('../../lib/progress', () => ({ recordProgress: vi.fn(async () => {}) }));
vi.mock('../../lib/xp', () => ({ awardXP: vi.fn(async () => {}) }));
vi.mock('../../lib/analytics', () => ({ track: vi.fn() }));
vi.mock('../../lib/performanceEngine', () => ({
  buildPerformanceSessionSummary: vi.fn(() => null),
  recordPerformanceSession: vi.fn(async () => {}),
}));
vi.mock('../../components/ui/ProgressRing', () => ({ ProgressRing: () => null }));
vi.mock('../../components/ui/GlassView', () => ({
  GlassView: ({ children }: { children?: React.ReactNode }) => children,
}));

import { QuizEngine } from '../../components/QuizEngine';

describe('G-28 quiz engine — mastery seeding', () => {
  beforeEach(() => vi.clearAllMocks());

  it('requests the batch at the difficulty implied by stored mastery', async () => {
    let tree!: TestRenderer.ReactTestRenderer;
    await act(async () => {
      tree = TestRenderer.create(React.createElement(QuizEngine, {
        subjectName: 'Maths',
        topicName: 'Algebra',
        totalQuestions: 5,
      }));
      // Flush the async startQuiz path (mastery lookup then batch fetch).
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(getQuizBatch).toHaveBeenCalled();
    const firstCall = getQuizBatch.mock.calls[0][0];
    // 90% mastery → "hard". The pre-fix default (50) would be "medium".
    expect(firstCall.difficulty).toBe('hard');

    tree.unmount();
  });
});
