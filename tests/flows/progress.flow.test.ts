import { beforeEach, describe, expect, it } from 'vitest';
import { useProgressStore } from '../../store/progressStore';
import {
  resetActivePortalContext,
  setActivePortalContext,
} from '../../src/infrastructure/portalContext';
import { testLog } from '../utils/flowLogger';
import { mockSupabase } from '../utils/mockSupabase';

describe('progress flow', () => {
  beforeEach(() => {
    resetActivePortalContext();
  });

  it('persists user_progress before awarding XP and local completion state', async () => {
    useProgressStore.setState({
      userId: mockSupabase.user.id,
      topicsStudied: {},
      xpTotal: 0,
      xpEvents: [],
      lastOpenedDate: new Date().toISOString().split('T')[0],
    });

    testLog('[TEST_FLOW]', 'progress:mark-topic-complete-success');
    await useProgressStore
      .getState()
      .markTopicDone('hs-math', '22222222-2222-4222-8222-222222222222', 'Linear Equations');

    expect(mockSupabase.db.user_progress).toContainEqual(
      expect.objectContaining({
        user_id: mockSupabase.user.id,
        subject_id: 'hs-math',
        topic_id: '22222222-2222-4222-8222-222222222222',
      }),
    );
    expect(useProgressStore.getState().xpTotal).toBe(10);
  });

  it('rolls back local topic completion and XP when user_progress persistence fails', async () => {
    useProgressStore.setState({
      userId: mockSupabase.user.id,
      topicsStudied: {},
      xpTotal: 0,
      xpEvents: [],
      lastOpenedDate: new Date().toISOString().split('T')[0],
    });
    mockSupabase.failNext('user_progress', 'upsert', 'user_progress write rejected');

    testLog('[TEST_FLOW]', 'progress:mark-topic-complete-db-failure');
    await expect(
      useProgressStore
        .getState()
        .markTopicDone('hs-math', '22222222-2222-4222-8222-222222222222', 'Linear Equations'),
    ).rejects.toThrow('user_progress write rejected');

    expect(useProgressStore.getState().xpTotal).toBe(0);
    expect(useProgressStore.getState().topicsStudied['hs-math'] ?? []).not.toContain('22222222-2222-4222-8222-222222222222');
  });

  it('defers portal-scoped cloud progress before onboarding selects a portal', async () => {
    const topicId = '22222222-2222-4222-8222-222222222222';
    mockSupabase.db.user_progress.push({
      user_id: mockSupabase.user.id,
      subject_id: 'hs-math',
      topic_id: topicId,
      portal_type: 'high_school',
    });
    useProgressStore.setState({
      userId: mockSupabase.user.id,
      topicsStudied: { 'hs-math': [topicId] },
    });

    await useProgressStore.getState().syncFromCloud();

    const portalScopedReads = mockSupabase.reads.filter(
      (read) => read.table === 'user_progress' || read.table === 'quiz_sessions',
    );
    expect(portalScopedReads).toHaveLength(0);
    expect(useProgressStore.getState().topicsStudied['hs-math']).toContain(topicId);
  });

  it('syncs portal-scoped cloud progress once the portal is known', async () => {
    const topicId = '22222222-2222-4222-8222-222222222222';
    setActivePortalContext({ learningMode: 'high_school', userId: mockSupabase.user.id });
    mockSupabase.db.user_progress.push({
      user_id: mockSupabase.user.id,
      subject_id: 'hs-math',
      topic_id: topicId,
      portal_type: 'high_school',
    });
    useProgressStore.setState({ userId: mockSupabase.user.id, topicsStudied: {} });

    await useProgressStore.getState().syncFromCloud();

    const progressRead = mockSupabase.reads.find((read) => read.table === 'user_progress');
    expect(progressRead?.filters).toContainEqual({
      column: 'portal_type',
      op: 'eq',
      value: 'high_school',
    });
    expect(useProgressStore.getState().topicsStudied['hs-math']).toContain(topicId);
  });

  it('retries quiz history without the topic embed when the relationship is drifted', async () => {
    const topicId = '22222222-2222-4222-8222-222222222222';
    setActivePortalContext({ learningMode: 'high_school', userId: mockSupabase.user.id });
    mockSupabase.db.quiz_sessions.push({
      user_id: mockSupabase.user.id,
      score: 8,
      total: 10,
      date: '2026-12-05T10:00:00.000Z',
      topic_id: topicId,
      portal_type: 'high_school',
    });
    useProgressStore.setState({ userId: mockSupabase.user.id, quizScores: [] });

    // Hosted drift: quiz_sessions.topic_id still references the renamed
    // legacy_topics table, so the `topics(title)` embed returns PGRST200.
    mockSupabase.failNext(
      'quiz_sessions',
      'select',
      "Could not find a relationship between 'quiz_sessions' and 'topics'",
      'PGRST200',
    );

    await useProgressStore.getState().syncFromCloud();

    const quizReads = mockSupabase.reads.filter((read) => read.table === 'quiz_sessions');
    expect(quizReads.length).toBeGreaterThanOrEqual(2);
    // The fallback must still hydrate quiz history, using the topic id.
    expect(useProgressStore.getState().quizScores).toContainEqual(
      expect.objectContaining({ score: 8, total: 10, topic: topicId }),
    );
  });
});
