import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applySweReviewOutcome,
  computeSweStreak,
  flushSweReviewQueue,
  loadSweDailyState,
  stableSweProfileId,
  submitSweReview,
} from '../../lib/sweReview';
import { Database } from '../../src/infrastructure/database';
import { getAllSweLexemeIds, getSwePack } from '../../src/domain/swe/runtime';
import type { RetentionProfile } from '../../lib/spacedRepetitionEngine';

vi.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    default: {
      getItem: vi.fn(async (key: string) => store.get(key) ?? null),
      setItem: vi.fn(async (key: string, value: string) => { store.set(key, value); }),
      getAllKeys: vi.fn(async () => [...store.keys()]),
      removeItem: vi.fn(async (key: string) => { store.delete(key); }),
      clear: vi.fn(async () => { store.clear(); }),
    },
  };
});

const USER = 'swe-user-1';
const NOW = new Date('2026-12-08T10:00:00.000Z');

const profileFor = (overrides: Partial<RetentionProfile> = {}): RetentionProfile => ({
  id: stableSweProfileId(USER, 'lex-swe-function-def'),
  level: 'subtopic',
  subjectId: 'UNI-SWE-FOUNDATIONS',
  topicId: 'swe-foundations:programming',
  subtopicId: 'lex-swe-function-def',
  lastReviewedAt: NOW.toISOString(),
  reviewCount: 1,
  retentionScore: 100,
  forgettingRisk: 0,
  nextReviewDate: NOW.toISOString(),
  reviewStage: 1,
  ...overrides,
});

const queryMock = (data: unknown = []) => vi
  .spyOn(Database, 'governedQuery')
  .mockReturnValue({ data, error: null } as never);

describe('SWE daily review on the governed SRS path', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    vi.restoreAllMocks();
  });

  it('seeds every pack lexeme into the one retention engine, due today', async () => {
    queryMock([]);
    const state = await loadSweDailyState(USER, NOW);
    expect(state.seededCount).toBe(getSwePack().units.reduce((sum, unit) => sum + unit.challenges.length, 0));
    expect(state.profiles.map((profile) => profile.subtopicId).sort()).toEqual([...getAllSweLexemeIds()].sort());
    expect(state.due).toHaveLength(state.profiles.length);
    expect(state.profiles.every((profile) => profile.subjectId === 'UNI-SWE-FOUNDATIONS')).toBe(true);
    expect(state.profiles.find((profile) => profile.subtopicId === 'lex-swe-function-def')?.topicId)
      .toBe('swe-foundations:programming');
    expect(state.queuedWrites).toBeGreaterThan(0);
  });

  it('advances a correct answer and resets a missed answer through the shipped stage logic', async () => {
    queryMock([]);
    const correct = applySweReviewOutcome(profileFor(), true, NOW);
    expect(correct.reviewStage).toBe(2);
    expect(new Date(correct.nextReviewDate).getTime()).toBeGreaterThan(NOW.getTime());

    const missed = applySweReviewOutcome(profileFor({ reviewStage: 5, retentionScore: 90 }), false, NOW);
    expect(missed.reviewStage).toBe(1);
    expect(missed.retentionScore).toBe(50);
    expect(new Date(missed.nextReviewDate).getTime()).toBe(NOW.getTime());

    const submitted = await submitSweReview(USER, 'swe-fnd-001', true, NOW);
    expect(submitted.profile.subtopicId).toBe('lex-swe-function-def');
    expect(submitted.profile.reviewStage).toBe(2);
    expect(Database.governedQuery).toHaveBeenCalledWith(expect.objectContaining({
      table: 'learning_retention_profiles',
      portalType: 'university',
      userId: USER,
    }));
  });

  it('computes streaks conservatively for repeat days, consecutive days and gaps', () => {
    const base = { lastActiveDate: '2026-12-07', currentStreak: 4, streakDays: 9 };
    expect(computeSweStreak(base, '2026-12-07')).toEqual(base);
    expect(computeSweStreak(base, '2026-12-08')).toEqual({
      lastActiveDate: '2026-12-08', currentStreak: 5, streakDays: 10,
    });
    expect(computeSweStreak(base, '2026-12-10')).toEqual({
      lastActiveDate: '2026-12-10', currentStreak: 1, streakDays: 10,
    });
  });

  it('flushes queued writes through Database.governedWrite and clears them on success', async () => {
    queryMock([]);
    await loadSweDailyState(USER, NOW);
    const write = vi.spyOn(Database, 'governedWrite').mockResolvedValue({} as never);

    const result = await flushSweReviewQueue(USER);
    expect(result.flushed).toBeGreaterThan(0);
    expect(result.failures).toEqual([]);
    expect(result.pending).toBe(0);
    expect(write).toHaveBeenCalledWith(
      'learning_retention_profiles',
      expect.objectContaining({
        id: stableSweProfileId(USER, 'lex-swe-function-def'),
        subject_id: 'UNI-SWE-FOUNDATIONS',
        subtopic_id: 'lex-swe-function-def',
        level: 'subtopic',
        user_id: USER,
      }),
      expect.objectContaining({
        action: 'upsert',
        portalType: 'university',
        userId: USER,
        matchFields: expect.objectContaining({
          user_id: USER,
          subject_id: 'UNI-SWE-FOUNDATIONS',
          level: 'subtopic',
        }),
      }),
    );
  });

  it('keeps failed governed writes queued and reports them explicitly', async () => {
    queryMock([]);
    await loadSweDailyState(USER, NOW);
    vi.spyOn(Database, 'governedWrite')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({} as never);

    const result = await flushSweReviewQueue(USER);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toContain('offline');
    expect(result.pending).toBe(1);
  });

  it('fails closed for an unauthenticated owner or unknown challenge', async () => {
    await expect(loadSweDailyState('   ', NOW)).rejects.toThrow(/authenticated user id/);
    queryMock([]);
    await expect(submitSweReview(USER, 'not-a-challenge', true, NOW))
      .rejects.toThrow(/\[SWE REVIEW ERROR\] Unknown challenge id/);
  });
});
