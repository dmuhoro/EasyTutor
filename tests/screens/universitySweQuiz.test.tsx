import React from 'react';
import TestRenderer, { act } from 'react-test-renderer';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sweTopicId } from '../../src/knowledge/taxonomies/swe';

const topicId = sweTopicId('UNI-SWE-PROGRAMMING', 'Control Flow and Functions');

const captured = vi.hoisted(() => ({
  onFinish: undefined as ((score: number, total: number) => Promise<void>) | undefined,
  topicId: undefined as string | undefined,
  addQuizScore: vi.fn(async () => {}),
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }),
  useLocalSearchParams: () => ({
    course: 'UNI-SWE-PROGRAMMING',
    topic: 'Control Flow and Functions',
    topicId,
  }),
}));

vi.mock('../../store/progressStore', () => ({
  useProgressStore: () => ({ addQuizScore: captured.addQuizScore }),
}));

vi.mock('../../store/roadmapStore', () => ({
  useRoadmapStore: (selector?: (state: { topicId: string | null }) => unknown) =>
    selector ? selector({ topicId: null }) : { topicId: null },
}));

vi.mock('../../components/QuizEngine', () => ({
  QuizEngine: (props: {
    topicId?: string;
    onFinish: (score: number, total: number) => Promise<void>;
  }) => {
    captured.onFinish = props.onFinish;
    captured.topicId = props.topicId;
    return React.createElement('QuizEngine');
  },
}));

import UniversityQuiz from '../../screens/university/[course]/quiz';

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

describe('university swe quiz screen', () => {
  beforeEach(() => {
    captured.addQuizScore.mockClear();
    captured.onFinish = undefined;
    captured.topicId = undefined;
  });

  it('passes the resolved route topicId to both the engine and the write', async () => {
    await act(async () => {
      TestRenderer.create(React.createElement(UniversityQuiz));
    });

    expect(captured.topicId).toBe(topicId);
    expect(captured.onFinish).toBeTypeOf('function');

    await act(async () => {
      await captured.onFinish!(8, 10);
    });

    expect(captured.addQuizScore).toHaveBeenCalledWith(
      8,
      10,
      'Control Flow and Functions',
      'UNI-SWE-PROGRAMMING',
      topicId,
    );
  });
});
