import { logSupabaseError } from './supabaseOps';
import { governedQuery, governedWrite } from './governedIntelligence';
import { resolveTopicIdOrThrow } from './resolveTopicId';

export interface RecordProgressParams {
  userId: string;
  topicId: string;
  subjectId: string; // Required for schema consistency
  isCorrect: boolean;
}

/**
 * Records topic-level progress, tracking attempts and mastery.
 * Idempotent: upserts or updates existing progress rows.
 *
 * All database access goes through the governed facade
 * (`governedQuery`/`governedWrite`), which stamps and filters `portal_type`
 * + `user_id`. Fail closed: the topic is resolved to a canonical DB UUID
 * BEFORE any read or write, and a failed read or write throws an explicit
 * error so progress is never silently dropped (Sprint 115, SWE B8; Sprint 126).
 */
export const recordProgress = async ({
  userId,
  topicId,
  subjectId,
  isCorrect
}: RecordProgressParams): Promise<void> => {
  const resolvedTopicId = await resolveTopicIdOrThrow(topicId, subjectId);

  // 1. Fetch existing progress (portal-scoped + owner-filtered by the facade)
  const { data, error } = await governedQuery('user_progress', '*', userId)
    .eq('topic_id', resolvedTopicId)
    .maybeSingle();

  if (error) {
    logSupabaseError('user_progress', 'select', error);
    throw new Error(`[DB WRITE FAILURE] [user_progress] select: ${error.message}`);
  }

  if (!data) {
    // 2a. Create new progress row if none exists
    console.log('[PROGRESS] creating new progress row', { userId, topicId: resolvedTopicId });
    await governedWrite('user_progress', userId, {
      user_id: userId,
      topic_id: resolvedTopicId,
      subject_id: subjectId,
      attempts: 1,
      correct_answers: isCorrect ? 1 : 0,
      mastery_level: isCorrect ? 20 : 5,
      last_activity: new Date().toISOString()
    }, 'insert');
    return;
  }

  // 2b. Update existing progress.
  // Read-then-upsert (not a bare governed `update`): the governed update
  // path scopes by owner+portal only, which would touch every topic row for
  // this learner. Upserting on the (user_id, topic_id) conflict keeps the
  // write to this single topic row (Sprint 115 §1.3 fallback, recorded).
  const existing = data as unknown as {
    attempts?: number;
    correct_answers?: number;
  } | null;
  const attempts = (existing?.attempts || 0) + 1;
  const correct = (existing?.correct_answers || 0) + (isCorrect ? 1 : 0);

  // Mastery calculation: percentage of correct answers capped at 100
  const mastery = Math.min(
    100,
    Math.round((correct / attempts) * 100)
  );

  console.log('[PROGRESS] updating existing progress', {
    userId,
    topicId: resolvedTopicId,
    attempts,
    mastery
  });

  await governedWrite('user_progress', userId, {
    user_id: userId,
    topic_id: resolvedTopicId,
    subject_id: subjectId,
    attempts,
    correct_answers: correct,
    mastery_level: mastery,
    last_activity: new Date().toISOString()
  }, 'upsert', { user_id: userId, topic_id: resolvedTopicId });
};
