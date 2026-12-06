import { beforeEach, describe, expect, it } from 'vitest';
import { useProgressStore } from '../../store/progressStore';
import { mockSupabase } from '../utils/mockSupabase';
import { warmLearningPort } from '../utils/warmLearningPort';
import {
  automotiveTopicId,
  automotiveTopics,
} from '../../src/knowledge/taxonomies/automotive';

/**
 * Sprint 106 — the automotive topic id the module picker carries must survive
 * the real write path: `addQuizScore` → learning port → governed write. The
 * store resolves a UUID by passthrough, so this proves the derived id (not a
 * title lookup) lands on the `quiz_sessions` row that the FK will validate.
 */
describe('university automotive quiz write', () => {
  warmLearningPort();

  beforeEach(() => {
    mockSupabase.db.quiz_sessions = [];
  });

  it('persists a quiz_sessions row with the derived subject and topic ids', async () => {
    useProgressStore.setState({ userId: mockSupabase.user.id, quizScores: [], xpTotal: 0 });

    const topic = automotiveTopics('UNI-AUTO-ENGINE').find(
      (entry) => entry.title === 'Cooling Systems',
    );
    expect(topic).toBeDefined();
    expect(topic!.id).toBe(automotiveTopicId('UNI-AUTO-ENGINE', 'Cooling Systems'));

    // Mirror the seed migration in the mock DB. The governed write validates
    // the FK against these rows, so a missing seed fails closed (as in prod).
    mockSupabase.db.subjects.push({
      id: 'UNI-AUTO-ENGINE',
      name: 'Engine',
      level: 'university',
    });
    mockSupabase.db.topics.push({
      id: topic!.id,
      subject_id: 'UNI-AUTO-ENGINE',
      title: topic!.title,
      sort_order: topic!.sort_order,
    });

    await useProgressStore
      .getState()
      .addQuizScore(7, 10, topic!.title, topic!.subject_id, topic!.id);

    expect(mockSupabase.db.quiz_sessions).toContainEqual(
      expect.objectContaining({
        user_id: mockSupabase.user.id,
        subject_id: 'UNI-AUTO-ENGINE',
        topic_id: topic!.id,
        score: 7,
        total: 10,
      }),
    );
  });

  it('fails closed when the automotive topic id is unresolved', async () => {
    useProgressStore.setState({ userId: mockSupabase.user.id, quizScores: [], xpTotal: 0 });
    mockSupabase.db.quiz_sessions = [];

    await expect(
      useProgressStore
        .getState()
        .addQuizScore(1, 10, 'Not A Real Module', 'UNI-AUTO-ENGINE'),
    ).rejects.toThrow('was not found in the "UNI-AUTO-ENGINE" curriculum');

    expect(mockSupabase.db.quiz_sessions).toHaveLength(0);
  });
});
