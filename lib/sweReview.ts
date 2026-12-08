import AsyncStorage from '@react-native-async-storage/async-storage';
import { Database, type GovernedQueryRequest } from '../src/infrastructure/database';
import type { GovernedPayload } from '../src/infrastructure/database/taxonomyGuards';
import type { PortalType } from '../src/types/canonical';
import {
  SWE_SUBJECT_PREFIX,
  getAllSweLexemeIds,
  getSweChallengeById,
  getSweChallengeIdForLexeme,
  getSweUnitIdForChallenge,
  getSweUnitIdForLexeme,
} from '../src/domain/swe/runtime';
import {
  calculateForgettingRisk,
  calculateRetention,
  getDueReviews,
  scheduleReview,
  type RetentionProfile,
} from './spacedRepetitionEngine';

/**
 * SWE daily-review adapter (B4).
 *
 * Structural mirror of `lib/germanReview.ts` over the shipped SWE pack.
 * Reuses the shipped spaced-repetition engine and its single
 * `learning_retention_profiles` table. Local writes are durable and queued;
 * cloud writes go only through `Database.governedWrite` (Constitution
 * Article III). SWE reviews resolve the `university` portal; no second SRS
 * table, no SWE-specific streak table, no silent local-only progress.
 */

const PROFILE_PREFIX = 'swe_review_profile_v1';
const QUEUE_PREFIX = 'swe_review_write_queue_v1';
const STREAK_KEY = 'swe_review_streak_v1';
const SWE_PORTAL: PortalType = 'university';
const RETENTION_TABLE = 'learning_retention_profiles';
const PROFILE_TABLE = 'profiles';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface SweStreakState {
  lastActiveDate: string | null;
  currentStreak: number;
  streakDays: number;
}

export interface QueuedSweWrite {
  id: string;
  table: typeof RETENTION_TABLE | typeof PROFILE_TABLE;
  payload: GovernedPayload;
  matchFields: Record<string, unknown>;
  portalType: PortalType;
  createdAt: string;
}

export interface SweDailyState {
  profiles: readonly RetentionProfile[];
  due: readonly RetentionProfile[];
  streak: SweStreakState;
  queuedWrites: number;
  seededCount: number;
}

export interface SweReviewSubmission {
  profile: RetentionProfile;
  streak: SweStreakState;
  queuedWrites: number;
}

export interface SweFlushResult {
  flushed: number;
  pending: number;
  failures: string[];
}

const emptyStreak = (): SweStreakState => ({
  lastActiveDate: null,
  currentStreak: 0,
  streakDays: 0,
});

const assertUserId = (userId: string): string => {
  const value = userId.trim();
  if (!value) throw new Error('[GOVERNANCE ERROR] SWE reviews require an authenticated user id.');
  return value;
};

const fnv1a = (input: string, seed: number): number => {
  let hash = seed >>> 0;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
};

/** Deterministic UUID-form id for a lexeme, shared by local cache and cloud upsert. */
export const stableSweProfileId = (userId: string, lexemeId: string): string => {
  const owner = assertUserId(userId);
  const name = `${owner}:${lexemeId}`;
  const hex = [
    fnv1a(`ns:${name}`, 0x811c9dc5),
    fnv1a(name, 0x9e3779b9),
    fnv1a(`${name}:ns`, 0x85ebca6b),
    fnv1a(`ns|${name}`, 0xc2b2ae35),
  ].map((part) => part.toString(16).padStart(8, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
};

const profileKey = (userId: string, profileId: string): string =>
  `${PROFILE_PREFIX}:${userId}:${profileId}`;

const queueKey = (userId: string, entryId: string): string =>
  `${QUEUE_PREFIX}:${userId}:${entryId}`;

const parseJson = <T>(raw: string | null): T | null => {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
};

const readJson = async <T>(key: string): Promise<T | null> =>
  parseJson<T>(await AsyncStorage.getItem(key));

const isRetentionProfile = (value: unknown): value is RetentionProfile => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.id === 'string'
    && typeof candidate.level === 'string'
    && typeof candidate.nextReviewDate === 'string'
    && typeof candidate.reviewStage === 'number';
};

const isQueuedWrite = (value: unknown): value is QueuedSweWrite => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return typeof candidate.id === 'string'
    && (candidate.table === RETENTION_TABLE || candidate.table === PROFILE_TABLE)
    && !!candidate.payload
    && typeof candidate.payload === 'object';
};

const readLocalProfiles = async (userId: string): Promise<RetentionProfile[]> => {
  const keys = await AsyncStorage.getAllKeys();
  const prefix = `${PROFILE_PREFIX}:${userId}:`;
  const raw = await Promise.all(
    keys.filter((key) => key.startsWith(prefix)).map((key) => AsyncStorage.getItem(key)),
  );
  return raw
    .map((value) => parseJson<unknown>(value))
    .filter(isRetentionProfile);
};

const readQueue = async (userId: string): Promise<QueuedSweWrite[]> => {
  const keys = await AsyncStorage.getAllKeys();
  const prefix = `${QUEUE_PREFIX}:${userId}:`;
  const raw = await Promise.all(
    keys.filter((key) => key.startsWith(prefix)).map((key) => AsyncStorage.getItem(key)),
  );
  return raw
    .map((value) => parseJson<unknown>(value))
    .filter(isQueuedWrite);
};

const cacheProfile = async (userId: string, profile: RetentionProfile): Promise<void> => {
  await AsyncStorage.setItem(profileKey(userId, profile.id), JSON.stringify(profile));
};

const enqueueWrite = async (userId: string, entry: QueuedSweWrite): Promise<void> => {
  await AsyncStorage.setItem(queueKey(userId, entry.id), JSON.stringify(entry));
};

const retentionMatchFields = (profile: RetentionProfile, userId: string): Record<string, unknown> => ({
  user_id: userId,
  subject_id: profile.subjectId ?? `${SWE_SUBJECT_PREFIX}FOUNDATIONS`,
  topic_id: profile.topicId ?? `${SWE_SUBJECT_PREFIX}FOUNDATIONS`,
  subtopic_id: profile.subtopicId ?? profile.id,
  level: profile.level,
});

const retentionPayload = (
  profile: RetentionProfile,
  userId: string,
  now: Date,
): GovernedPayload => ({
  id: profile.id,
  user_id: userId,
  subject_id: profile.subjectId ?? `${SWE_SUBJECT_PREFIX}FOUNDATIONS`,
  topic_id: profile.topicId ?? `${SWE_SUBJECT_PREFIX}FOUNDATIONS`,
  subtopic_id: profile.subtopicId ?? profile.id,
  level: profile.level,
  last_reviewed_at: profile.lastReviewedAt,
  review_count: profile.reviewCount,
  retention_score: profile.retentionScore,
  forgetting_risk: profile.forgettingRisk,
  next_review_date: profile.nextReviewDate,
  review_stage: profile.reviewStage,
  updated_at: now.toISOString(),
});

const queueRetentionProfile = async (
  userId: string,
  profile: RetentionProfile,
  now: Date,
): Promise<void> => {
  await enqueueWrite(userId, {
    id: `${RETENTION_TABLE}:${profile.id}`,
    table: RETENTION_TABLE,
    payload: retentionPayload(profile, userId, now),
    matchFields: retentionMatchFields(profile, userId),
    portalType: SWE_PORTAL,
    createdAt: now.toISOString(),
  });
};

const fromRetentionRow = (value: unknown): RetentionProfile | null => {
  if (!value || typeof value !== 'object') return null;
  const row = value as Record<string, unknown>;
  const id = row.id;
  if (typeof id !== 'string') return null;
  const level = (row.level ?? 'subtopic') as RetentionProfile['level'];
  const subtopicId = typeof row.subtopic_id === 'string' ? row.subtopic_id : undefined;
  const profile: RetentionProfile = {
    id,
    level,
    subjectId: typeof row.subject_id === 'string' ? row.subject_id : `${SWE_SUBJECT_PREFIX}FOUNDATIONS`,
    topicId: typeof row.topic_id === 'string' ? row.topic_id : undefined,
    subtopicId,
    lastReviewedAt: String(row.last_reviewed_at ?? new Date().toISOString()),
    reviewCount: Number(row.review_count ?? 0),
    retentionScore: Number(row.retention_score ?? 100),
    forgettingRisk: Number(row.forgetting_risk ?? 0),
    nextReviewDate: String(row.next_review_date ?? new Date().toISOString()),
    reviewStage: Number(row.review_stage ?? 1),
  };
  return isRetentionProfile(profile) ? profile : null;
};

const dateStamp = (date: Date): string => date.toISOString().slice(0, 10);

/** Pure streak calculation. A missed day starts a fresh streak, never a silent carry-over. */
export const computeSweStreak = (
  current: SweStreakState,
  today: string,
): SweStreakState => {
  if (current.lastActiveDate === today) return current;
  const yesterday = new Date(`${today}T00:00:00.000Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);
  const continued = current.lastActiveDate === dateStamp(yesterday);
  return {
    lastActiveDate: today,
    currentStreak: continued ? current.currentStreak + 1 : 1,
    streakDays: current.streakDays + 1,
  };
};

const loadStreak = async (userId: string): Promise<SweStreakState> => {
  const cached = await readJson<SweStreakState>(`${STREAK_KEY}:${userId}`);
  if (cached && typeof cached.currentStreak === 'number') return cached;

  const request: GovernedQueryRequest = {
    table: PROFILE_TABLE,
    columns: 'id,last_active_date,current_streak,streak_days',
    portalType: SWE_PORTAL,
    userId,
  };
  const { data, error } = await Database.governedQuery(request) as unknown as {
    data: unknown;
    error: { message: string } | null;
  };
  if (error) return emptyStreak();

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== 'object') return emptyStreak();
  const record = row as Record<string, unknown>;
  return {
    lastActiveDate: typeof record.last_active_date === 'string' ? record.last_active_date.slice(0, 10) : null,
    currentStreak: Number(record.current_streak ?? 0),
    streakDays: Number(record.streak_days ?? 0),
  };
};

const queueStreakWrite = async (
  userId: string,
  streak: SweStreakState,
  now: Date,
): Promise<void> => {
  await enqueueWrite(userId, {
    id: `${PROFILE_TABLE}:${userId}`,
    table: PROFILE_TABLE,
    payload: {
      id: userId,
      last_active_date: streak.lastActiveDate,
      current_streak: streak.currentStreak,
      streak_days: streak.streakDays,
      updated_at: now.toISOString(),
    },
    matchFields: { id: userId },
    portalType: SWE_PORTAL,
    createdAt: now.toISOString(),
  });
};

const initialProfile = (
  userId: string,
  lexemeId: string,
  unitId: string,
  now: Date,
): RetentionProfile => ({
  id: stableSweProfileId(userId, lexemeId),
  level: 'subtopic',
  subjectId: `${SWE_SUBJECT_PREFIX}FOUNDATIONS`,
  topicId: unitId,
  subtopicId: lexemeId,
  lastReviewedAt: now.toISOString(),
  reviewCount: 0,
  retentionScore: 100,
  forgettingRisk: 0,
  nextReviewDate: now.toISOString(),
  reviewStage: 1,
});

/** Load local profiles, reconcile remote rows, and seed missing lexemes durably. */
export const loadSweDailyState = async (
  userIdInput: string,
  now: Date = new Date(),
): Promise<SweDailyState> => {
  const userId = assertUserId(userIdInput);
  let profiles = await readLocalProfiles(userId);

  if (profiles.length === 0) {
    const { data, error } = await Database.governedQuery({
      table: RETENTION_TABLE,
      columns: '*',
      portalType: SWE_PORTAL,
      userId,
    }) as unknown as { data: unknown; error: { message: string } | null };

    if (!error && Array.isArray(data)) {
      const remote = data.map(fromRetentionRow).filter((profile): profile is RetentionProfile => !!profile);
      for (const profile of remote) await cacheProfile(userId, profile);
      profiles = remote;
    }
  }

  const knownLexemes = new Set(
    profiles.map((profile) => profile.subtopicId).filter((value): value is string => !!value),
  );
  let seededCount = 0;
  for (const lexemeId of getAllSweLexemeIds()) {
    if (knownLexemes.has(lexemeId)) continue;
    const challengeId = getSweChallengeIdForLexeme(lexemeId);
    const unitId = challengeId
      ? getSweUnitIdForChallenge(challengeId) ?? getSweUnitIdForLexeme(lexemeId)
      : getSweUnitIdForLexeme(lexemeId);
    if (!unitId) {
      throw new Error(`[SWE REVIEW ERROR] Pack lexeme ${lexemeId} has no unit.`);
    }
    const profile = initialProfile(userId, lexemeId, unitId, now);
    await cacheProfile(userId, profile);
    await queueRetentionProfile(userId, profile, now);
    profiles.push(profile);
    seededCount += 1;
  }

  const due = await getDueReviews(() => Promise.resolve(profiles));
  const streak = await loadStreak(userId);
  const queue = await readQueue(userId);
  return { profiles, due, streak, queuedWrites: queue.length, seededCount };
};

/** Apply the shipped stage logic to a correct/incorrect lexeme answer. */
export const applySweReviewOutcome = (
  profile: RetentionProfile,
  correct: boolean,
  now: Date,
): RetentionProfile => {
  const nextStage = correct
    ? Math.min(profile.reviewStage + 1, 7)
    : 1;
  const nextDate = scheduleReview(nextStage, now);
  const retentionScore = correct
    ? calculateRetention(now, profile.reviewCount + 1)
    : 50;
  const daysUntilNext = Math.max(0, Math.round((nextDate.getTime() - now.getTime()) / MS_PER_DAY));
  return {
    ...profile,
    lastReviewedAt: now.toISOString(),
    reviewCount: profile.reviewCount + 1,
    reviewStage: nextStage,
    nextReviewDate: nextDate.toISOString(),
    retentionScore,
    forgettingRisk: calculateForgettingRisk(retentionScore, daysUntilNext),
  };
};

/** Record a drill answer at the real submission boundary. */
export const submitSweReview = async (
  userIdInput: string,
  challengeId: string,
  correct: boolean,
  now: Date = new Date(),
): Promise<SweReviewSubmission> => {
  const userId = assertUserId(userIdInput);
  const challenge = getSweChallengeById(challengeId);
  if (!challenge) throw new Error(`[SWE REVIEW ERROR] Unknown challenge id: ${challengeId}`);

  const state = await loadSweDailyState(userId, now);
  const existing = state.profiles.find((profile) => profile.subtopicId === challenge.lexemeId);
  if (!existing) throw new Error('[SWE REVIEW ERROR] Challenge lexeme has no retention profile.');

  const updated = applySweReviewOutcome(existing, correct, now);
  await cacheProfile(userId, updated);
  await queueRetentionProfile(userId, updated, now);

  const today = dateStamp(now);
  const streak = computeSweStreak(state.streak, today);
  if (streak !== state.streak) {
    await AsyncStorage.setItem(`${STREAK_KEY}:${userId}`, JSON.stringify(streak));
    await queueStreakWrite(userId, streak, now);
  }

  const queue = await readQueue(userId);
  return { profile: updated, streak, queuedWrites: queue.length };
};

/** Drain queued governed writes. Failures stay queued and are reported. */
export const flushSweReviewQueue = async (userIdInput: string): Promise<SweFlushResult> => {
  const userId = assertUserId(userIdInput);
  const entries = await readQueue(userId);
  const failures: string[] = [];
  let flushed = 0;

  for (const entry of entries) {
    try {
      await Database.governedWrite(entry.table, entry.payload, {
        action: 'upsert',
        portalType: entry.portalType,
        userId,
        matchFields: entry.matchFields,
      });
      await AsyncStorage.removeItem(queueKey(userId, entry.id));
      flushed += 1;
    } catch (error) {
      failures.push(`${entry.id}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return { flushed, pending: (await readQueue(userId)).length, failures };
};
