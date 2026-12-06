import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getQuizBatch } from '../../lib/quizProvider';
import * as aiQuiz from '../../lib/aiQuiz';
import { mockSupabase } from '../utils/mockSupabase';

const chunk = {
  content: 'Thermostat regulates coolant flow.',
  similarity: 0.9,
  metadata: { source: 'Engine Notes', chapter_no: 2, page: 14 },
};

const { retrieveRelevantChunks } = vi.hoisted(() => ({
  retrieveRelevantChunks: vi.fn(),
}));

vi.mock('../../lib/retrieval', () => ({ retrieveRelevantChunks }));

vi.mock('../../lib/supabaseOps', () => ({
  getSupabaseClient: () => mockSupabase.client,
  getAuthenticatedUser: async () => mockSupabase.user,
  logSupabaseError: vi.fn(),
}));

describe('getQuizBatch — grounding wiring', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.clearAllMocks();
    mockSupabase.db.quiz_sessions = [];
    retrieveRelevantChunks.mockResolvedValue([chunk]);
  });

  it('passes retrieved private chunks to the quiz generator', async () => {
    const spy = vi.spyOn(aiQuiz, 'generateAIQuizBatch').mockResolvedValueOnce([]);

    await getQuizBatch({
      topicId: '22222222-2222-4222-8222-222222222222',
      topicTitle: 'Cooling Systems',
      subjectId: 'UNI-AUTO-ENGINE',
      difficulty: 'medium',
    });

    expect(retrieveRelevantChunks).toHaveBeenCalledWith(
      'Cooling Systems',
      expect.objectContaining({ taxonomy_scope: 'UNI-AUTO-ENGINE' }),
      expect.objectContaining({ maxChunks: 3 }),
    );
    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({
        topicTitle: 'Cooling Systems',
        grounding: { chunks: [chunk] },
      }),
    );
  });

  it('fails safe to an empty grounding when retrieval throws', async () => {
    retrieveRelevantChunks.mockRejectedValueOnce(new Error('retrieval unavailable'));
    const spy = vi.spyOn(aiQuiz, 'generateAIQuizBatch').mockResolvedValueOnce([]);

    await getQuizBatch({
      topicId: '22222222-2222-4222-8222-222222222222',
      topicTitle: 'Cooling Systems',
      subjectId: 'UNI-AUTO-ENGINE',
      difficulty: 'medium',
    });

    expect(spy).toHaveBeenCalledWith(
      expect.objectContaining({ grounding: { chunks: [] } }),
    );
  });
});
