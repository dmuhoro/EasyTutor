import AsyncStorage from '@react-native-async-storage/async-storage';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  applyGermanReviewOutcome,
  computeGermanStreak,
  flushGermanReviewQueue,
  loadGermanDailyState,
  stableLexemeProfileId,
  submitGermanReview,
} from '../../lib/germanReview';
import { Database } from '../../src/infrastructure/database';
import { getAllLexemeIds, getGermanPack } from '../../src/domain/language/runtime';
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

const USER = 'german-user-1';
const NOW = new Date('2026-11-29T10:00:00.000Z');

const profileFor = (overrides: Partial<RetentionProfile> = {}): RetentionProfile => ({
  id: stableLexemeProfileId(USER, 'lex-guten-tag'),
  level: 'subtopic',
  subjectId: 'sd-german',
  topicId: 'sd-german:a1-survival',
  subtopicId: 'lex-guten-tag',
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

describe('German daily review on the governed SRS path', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    vi.restoreAllMocks();
  });

  it('seeds every pack lexeme into the one retention engine, due today', async () => {
    queryMock([]);
    const state = await loadGermanDailyState(USER, NOW);
    expect(state.seededCount).toBe(getGermanPack().units.reduce((sum, unit) => sum + unit.challenges.length, 0));
    expect(state.profiles.map((profile) => profile.subtopicId).sort()).toEqual([...getAllLexemeIds()].sort());
    expect(state.due).toHaveLength(state.profiles.length);
    expect(state.profiles.every((profile) => profile.subjectId === 'sd-german')).toBe(true);
    expect(state.profiles.find((profile) => profile.subtopicId === 'lex-guten-tag')?.topicId)
      .toBe('sd-german:a1-survival');
    expect(state.queuedWrites).toBeGreaterThan(0);
  });

  it('advances a correct answer and resets a missed answer through the shipped stage logic', async () => {
    queryMock([]);
    const correct = applyGermanReviewOutcome(profileFor(), true, NOW);
    expect(correct.reviewStage).toBe(2);
    expect(new Date(correct.nextReviewDate).getTime()).toBeGreaterThan(NOW.getTime());

    const missed = applyGermanReviewOutcome(profileFor({ reviewStage: 5, retentionScore: 90 }), false, NOW);
    expect(missed.reviewStage).toBe(1);
    expect(missed.retentionScore).toBe(50);
    expect(new Date(missed.nextReviewDate).getTime()).toBe(NOW.getTime());

    const submitted = await submitGermanReview(USER, 'de-a1-001', true, NOW);
    expect(submitted.profile.subtopicId).toBe('lex-guten-tag');
    expect(submitted.profile.reviewStage).toBe(2);
    expect(Database.governedQuery).toHaveBeenCalledWith(expect.objectContaining({
      table: 'learning_retention_profiles',
      portalType: 'knowledge_explorer',
      userId: USER,
    }));
  });

  it('computes streaks conservatively for repeat days, consecutive days and gaps', () => {
    const base = { lastActiveDate: '2026-11-28', currentStreak: 4, streakDays: 9 };
    expect(computeGermanStreak(base, '2026-11-28')).toEqual(base);
    expect(computeGermanStreak(base, '2026-11-29')).toEqual({
      lastActiveDate: '2026-11-29', currentStreak: 5, streakDays: 10,
    });
    expect(computeGermanStreak(base, '2026-12-01')).toEqual({
      lastActiveDate: '2026-12-01', currentStreak: 1, streakDays: 10,
    });
  });

  it('flushes queued writes through Database.governedWrite and clears them on success', async () => {
    queryMock([]);
    await loadGermanDailyState(USER, NOW);
    const write = vi.spyOn(Database, 'governedWrite').mockResolvedValue({} as never);

    const result = await flushGermanReviewQueue(USER);
    expect(result.flushed).toBeGreaterThan(0);
    expect(result.failures).toEqual([]);
    expect(result.pending).toBe(0);
    expect(write).toHaveBeenCalledWith(
      'learning_retention_profiles',
      expect.objectContaining({
        id: stableLexemeProfileId(USER, 'lex-guten-tag'),
        subject_id: 'sd-german',
        subtopic_id: 'lex-guten-tag',
        level: 'subtopic',
        user_id: USER,
      }),
      expect.objectContaining({
        action: 'upsert',
        portalType: 'knowledge_explorer',
        userId: USER,
        matchFields: expect.objectContaining({
          user_id: USER,
          subject_id: 'sd-german',
          level: 'subtopic',
        }),
      }),
    );
  });

  it('keeps failed governed writes queued and reports them explicitly', async () => {
    queryMock([]);
    await loadGermanDailyState(USER, NOW);
    vi.spyOn(Database, 'governedWrite')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({} as never);

    const result = await flushGermanReviewQueue(USER);
    expect(result.failures).toHaveLength(1);
    expect(result.failures[0]).toContain('offline');
    expect(result.pending).toBe(1);
  });

  it('fails closed for an unauthenticated owner or unknown challenge', async () => {
    await expect(loadGermanDailyState('   ', NOW)).rejects.toThrow(/authenticated user id/);
    queryMock([]);
    await expect(submitGermanReview(USER, 'not-a-challenge', true, NOW))
      .rejects.toThrow(/Unknown challenge id/);
  });
});
