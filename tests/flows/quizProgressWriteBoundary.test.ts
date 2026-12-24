/**
 * Fail-closed quiz / progress write boundary (core learner journey).
 *
 * Red-before proof: before wiring strict topic resolution and surfacing
 * persistence failures in `lib/quizProvider.ts` and `lib/progress.ts`, an
 * unresolved local topic id (`hs-math:algebra`) or a failed governed insert
 * was swallowed with only `console.warn` / `logSupabaseError`. The real
 * `quiz_sessions` / `user_progress` paths could therefore claim success while
 * the canonical FK rejected the row (silent drop).
 *
 * These tests exercise the real modules against `mockSupabase`, which enforces
 * the same `topics(id)` UUID FK as hosted Postgres. No AI calls are made.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getQuizBatch } from '../../lib/quizProvider';
import { recordProgress } from '../../lib/progress';
import { resolveTopicIdOrThrow } from '../../lib/resolveTopicId';
import * as aiQuiz from '../../lib/aiQuiz';
import { setCachedQuiz } from '../../lib/quizCache';
import { mockSupabase, TEST_USER_ID } from '../utils/mockSupabase';

vi.mock('../../lib/supabaseOps', () => ({
  getSupabaseClient: () => mockSupabase.client,
  getAuthenticatedUser: async () => mockSupabase.user,
  logSupabaseError: vi.fn(),
}));

vi.mock('../../lib/retrieval', () => ({
  retrieveRelevantChunks: vi.fn(async () => []),
}));

const CANONICAL_ALGEBRA_ID = '525293cf-c922-44a5-8b70-676a1c748865';
const LOCAL_ALGEBRA_ID = 'hs-math:algebra';
const SUBJECT_ID = 'hs-math';

const generatedBatch = [
  { question: 'Solve 2x = 6', options: ['1', '2', '3', '4'], correctIndex: 2, explanation: 'Divide by 2' },
];

/** Hosted state before the canonical hs-math seed migration: no hs-math topics. */
const withUnseededHostedTopics = () => {
  mockSupabase.db.subjects = mockSupabase.db.subjects.filter((s) => s.id !== SUBJECT_ID);
  mockSupabase.db.topics = mockSupabase.db.topics.filter((t) => t.subject_id !== SUBJECT_ID);
};

/** Hosted state after the canonical hs-math seed migration. */
const withSeededHostedTopics = () => {
  mockSupabase.db.subjects.push({
    id: SUBJECT_ID,
    name: 'Mathematics',
    icon: '🧮',
    level: 'high_school',
    description: 'KCSE Mathematics (Form 1–4)',
    kicd_ref: 'KICD/MAT/001',
  });
  mockSupabase.db.topics.push({
    id: CANONICAL_ALGEBRA_ID,
    subject_id: SUBJECT_ID,
    title: 'Algebra',
    subtopics: ['Linear Equations'],
    form_level: 'KCSE Syllabus',
    sort_order: 1,
  });
};

beforeEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
  mockSupabase.reset();
  setCachedQuiz('Algebra-medium', []);
  vi.spyOn(aiQuiz, 'generateAIQuizBatch').mockResolvedValue(generatedBatch);
});

describe('quiz_sessions write boundary — no silent drops', () => {
  it('refuses quiz persistence when the local topic cannot resolve to a canonical UUID', async () => {
    withUnseededHostedTopics();

    await expect(getQuizBatch({
      topicId: LOCAL_ALGEBRA_ID,
      topicTitle: 'Algebra',
      subjectId: SUBJECT_ID,
      difficulty: 'medium',
    })).rejects.toThrow(/DB WRITE FAILURE|not found in the .*curriculum/i);

    expect(mockSupabase.db.quiz_sessions).toHaveLength(0);
  });

  it('resolves local topic id to the canonical UUID before writing quiz_sessions', async () => {
    withSeededHostedTopics();

    const batch = await getQuizBatch({
      topicId: LOCAL_ALGEBRA_ID,
      topicTitle: 'Algebra',
      subjectId: SUBJECT_ID,
      difficulty: 'medium',
    });

    expect(batch).toHaveLength(1);
    expect(mockSupabase.db.quiz_sessions).toHaveLength(1);
    expect(mockSupabase.db.quiz_sessions[0].topic_id).toBe(CANONICAL_ALGEBRA_ID);
    expect(mockSupabase.db.quiz_sessions[0].topic_id).not.toBe(LOCAL_ALGEBRA_ID);
  });

  it('surfaces a governed FK write failure instead of swallowing it as a fallback', async () => {
    withSeededHostedTopics();
    mockSupabase.failNext('quiz_sessions', 'insert', 'insert or update on table "quiz_sessions" violates foreign key constraint "quiz_sessions_topic_id_fkey"', '23503');

    await expect(getQuizBatch({
      topicId: LOCAL_ALGEBRA_ID,
      topicTitle: 'Algebra',
      subjectId: SUBJECT_ID,
      difficulty: 'medium',
    })).rejects.toThrow(/DB WRITE FAILURE|quiz_sessions/);

    expect(mockSupabase.db.quiz_sessions).toHaveLength(0);
  });
});

describe('user_progress write boundary — no silent drops', () => {
  it('refuses progress write when the local topic cannot resolve, without reading progress', async () => {
    withUnseededHostedTopics();

    await expect(recordProgress({
      userId: TEST_USER_ID,
      topicId: LOCAL_ALGEBRA_ID,
      subjectId: SUBJECT_ID,
      isCorrect: true,
    })).rejects.toThrow(/DB WRITE FAILURE|not found in the .*curriculum/i);

    expect(mockSupabase.db.user_progress).toHaveLength(0);
    expect(mockSupabase.reads.filter((r) => r.table === 'user_progress')).toHaveLength(0);
  });

  it('writes progress against the canonical topic UUID after resolution', async () => {
    withSeededHostedTopics();

    await recordProgress({
      userId: TEST_USER_ID,
      topicId: LOCAL_ALGEBRA_ID,
      subjectId: SUBJECT_ID,
      isCorrect: true,
    });

    expect(mockSupabase.db.user_progress).toHaveLength(1);
    expect(mockSupabase.db.user_progress[0].topic_id).toBe(CANONICAL_ALGEBRA_ID);
  });

  it('surfaces an insert failure instead of silently dropping first-attempt progress', async () => {
    withSeededHostedTopics();
    mockSupabase.failNext('user_progress', 'insert', 'insert or update on table "user_progress" violates foreign key constraint', '23503');

    await expect(recordProgress({
      userId: TEST_USER_ID,
      topicId: LOCAL_ALGEBRA_ID,
      subjectId: SUBJECT_ID,
      isCorrect: true,
    })).rejects.toThrow(/DB WRITE FAILURE|user_progress/);

    expect(mockSupabase.db.user_progress).toHaveLength(0);
  });

  it('surfaces an upsert failure instead of silently dropping later-attempt progress', async () => {
    withSeededHostedTopics();
    mockSupabase.db.user_progress.push({
      id: '99999999-9999-9999-9999-999999999999',
      user_id: TEST_USER_ID,
      topic_id: CANONICAL_ALGEBRA_ID,
      subject_id: SUBJECT_ID,
      portal_type: 'high_school',
      attempts: 1,
      correct_answers: 0,
      mastery_level: 5,
    });
    mockSupabase.failNext('user_progress', 'upsert', 'upsert violates foreign key constraint', '23503');

    await expect(recordProgress({
      userId: TEST_USER_ID,
      topicId: CANONICAL_ALGEBRA_ID,
      subjectId: SUBJECT_ID,
      isCorrect: true,
    })).rejects.toThrow(/DB WRITE FAILURE|user_progress/);

    expect(mockSupabase.db.user_progress[0].attempts).toBe(1);
  });
});

describe('existing strict resolver negative control', () => {
  it('still throws on an unresolvable topic', async () => {
    withUnseededHostedTopics();
    await expect(resolveTopicIdOrThrow(LOCAL_ALGEBRA_ID, SUBJECT_ID))
      .rejects.toThrow(/\[DB WRITE FAILURE\]/);
  });
});
