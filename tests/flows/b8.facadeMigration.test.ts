/**
 * SWE B8 — legacy `.from()` sites now route through the governed facade.
 *
 * Red-before proof: on the pre-B8 code none of `recordProgress`,
 * `fetchCachedFromDB`/`getQuizBatch` or `generateStudyRoadmap` import
 * `lib/governedIntelligence`, so every `governedQuery`/`governedWrite`
 * assertion below fails there. Green-after: this suite passes.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TEST_USER_ID } from '../utils/mockSupabase';

const { governedQuery, governedWrite } = vi.hoisted(() => ({
  governedQuery: vi.fn(),
  governedWrite: vi.fn(),
}));

vi.mock('../../lib/governedIntelligence', () => ({
  governedQuery,
  governedWrite,
}));

vi.mock('../../lib/supabaseOps', async () => {
  const actual = await vi.importActual('../../lib/supabaseOps');
  return {
    ...(actual as Record<string, unknown>),
    getAuthenticatedUser: vi.fn(async () => ({ id: TEST_USER_ID })),
    logSupabaseError: vi.fn(),
  };
});

vi.mock('../../lib/retrieval', () => ({
  retrieveRelevantChunks: vi.fn(async () => []),
}));

vi.mock('../../lib/ai/providerResolver', () => ({
  resolveProviderSelection: vi.fn(async () => ({ provider: 'local' })),
}));

const { executeWithReliability } = vi.hoisted(() => ({
  executeWithReliability: vi.fn(),
}));

vi.mock('../../lib/ai/reliability', () => ({
  executeWithReliability,
}));

vi.mock('../../lib/resolveTopicId', async () => {
  const actual = await vi.importActual<typeof import('../../lib/resolveTopicId')>('../../lib/resolveTopicId');
  return {
    ...actual,
    resolveTopicId: vi.fn(async () => 'resolved-topic-id'),
  };
});

import { recordProgress } from '../../lib/progress';
import { fetchCachedFromDB, getQuizBatch } from '../../lib/quizProvider';
import * as aiQuiz from '../../lib/aiQuiz';
import { generateStudyRoadmap } from '../../lib/api';
import { getAuthenticatedUser } from '../../lib/supabaseOps';

/** Chainable governed-read builder resolving to `result` when awaited. */
const queryBuilder = (result: { data: unknown; error: unknown }) => {
  const builder: Record<string, unknown> = {};
  builder.eq = vi.fn(() => builder);
  builder.limit = vi.fn(() => builder);
  builder.order = vi.fn(() => builder);
  builder.maybeSingle = vi.fn(async () => result);
  builder.then = (resolve: (value: unknown) => void) => resolve(result);
  return builder;
};

const TOPIC = '22222222-2222-4222-8222-222222222222';

beforeEach(() => {
  vi.clearAllMocks();
  governedWrite.mockResolvedValue({});
});

describe('B8 — recordProgress routes through the facade', () => {
  it('reads portal-scoped + owner-filtered, inserts on first attempt', async () => {
    governedQuery.mockReturnValue(queryBuilder({ data: null, error: null }));

    await recordProgress({ userId: TEST_USER_ID, topicId: TOPIC, subjectId: 'hs-math', isCorrect: true });

    expect(governedQuery).toHaveBeenCalledWith('user_progress', '*', TEST_USER_ID);
    expect(governedWrite).toHaveBeenCalledWith(
      'user_progress',
      TEST_USER_ID,
      expect.objectContaining({
        user_id: TEST_USER_ID,
        topic_id: TOPIC,
        subject_id: 'hs-math',
        attempts: 1,
        correct_answers: 1,
        mastery_level: 20,
      }),
      'insert',
    );
  });

  it('read-then-upserts the single topic row on later attempts', async () => {
    governedQuery.mockReturnValue(
      queryBuilder({
        data: { attempts: 1, correct_answers: 0 },
        error: null,
      }),
    );

    await recordProgress({ userId: TEST_USER_ID, topicId: TOPIC, subjectId: 'hs-math', isCorrect: true });

    expect(governedWrite).toHaveBeenCalledWith(
      'user_progress',
      TEST_USER_ID,
      expect.objectContaining({
        user_id: TEST_USER_ID,
        topic_id: TOPIC,
        attempts: 2,
        correct_answers: 1,
        mastery_level: 50,
      }),
      'upsert',
      { user_id: TEST_USER_ID, topic_id: TOPIC },
    );
  });

  it('never writes when the governed read fails (fail closed)', async () => {
    governedQuery.mockReturnValue(
      queryBuilder({ data: null, error: { message: 'boom' } }),
    );

    // Sprint 126 strengthened this control: a failed read must both refuse the
    // write AND surface an explicit [DB WRITE FAILURE] reason to the caller.
    await expect(
      recordProgress({ userId: TEST_USER_ID, topicId: TOPIC, subjectId: 'hs-math', isCorrect: true }),
    ).rejects.toThrow(/\[DB WRITE FAILURE\]/);

    expect(governedWrite).not.toHaveBeenCalled();
  });
});

describe('B8 — quiz paths route through the facade', () => {
  it('fetchCachedFromDB reads owner-filtered and maps rows', async () => {
    governedQuery.mockReturnValue(
      queryBuilder({
        data: [
          {
            question_text: 'Q?',
            options: ['A', 'B', 'C', 'D'],
            correct_index: 1,
            explanation: 'why',
          },
        ],
        error: null,
      }),
    );

    const rows = await fetchCachedFromDB(TOPIC, TEST_USER_ID);

    expect(governedQuery).toHaveBeenCalledWith('quiz_sessions', '*', TEST_USER_ID);
    expect(rows).toEqual([
      { question: 'Q?', options: ['A', 'B', 'C', 'D'], correctIndex: 1, explanation: 'why' },
    ]);
  });

  it('fetchCachedFromDB fails closed to [] when unauthenticated', async () => {
    vi.mocked(getAuthenticatedUser).mockRejectedValueOnce(new Error('no session'));

    const rows = await fetchCachedFromDB(TOPIC);

    expect(rows).toEqual([]);
    expect(governedQuery).not.toHaveBeenCalled();
  });

  it('getQuizBatch persists generated questions via governed insert', async () => {
    governedQuery.mockReturnValue(queryBuilder({ data: [], error: null }));
    vi.spyOn(aiQuiz, 'generateAIQuizBatch').mockResolvedValueOnce([
      { question: 'AI?', options: ['A', 'B', 'C', 'D'], correctIndex: 0, explanation: 'e' },
    ]);

    const batch = await getQuizBatch({
      topicId: TOPIC,
      topicTitle: 'algebra',
      subjectId: 'hs-math',
      difficulty: 'medium',
    });

    expect(batch).toHaveLength(1);
    expect(governedWrite).toHaveBeenCalledWith(
      'quiz_sessions',
      TEST_USER_ID,
      [
        expect.objectContaining({
          user_id: TEST_USER_ID,
          subject_id: 'hs-math',
          topic_id: TOPIC,
          question_text: 'AI?',
          ai_generated: true,
        }),
      ],
      'insert',
    );
  });
});

describe('B8 — roadmap persist routes through the facade', () => {
  it('upserts cached_roadmaps with the user_id,topic_id conflict target', async () => {
    vi.mocked(executeWithReliability).mockResolvedValueOnce({
      success: true,
      data: { title: 'R', days: [] },
      provider: 'local',
    });

    const result = await generateStudyRoadmap(
      'Algebra',
      'hs-math',
      TOPIC,
      TEST_USER_ID,
    );

    expect(result.success).toBe(true);
    expect(governedWrite).toHaveBeenCalledWith(
      'cached_roadmaps',
      TEST_USER_ID,
      expect.objectContaining({
        user_id: TEST_USER_ID,
        subject_id: 'hs-math',
        topic_id: 'resolved-topic-id',
      }),
      'upsert',
      { user_id: TEST_USER_ID, topic_id: 'resolved-topic-id' },
    );
  });
});
