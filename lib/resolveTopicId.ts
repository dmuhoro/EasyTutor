import { stableHashId } from './stableId';
import { getSupabaseClient, logSupabaseError } from './supabaseOps';

/**
 * Returns true if value is a valid UUID v1-v5.
 */
export const isUUID = (value: string): boolean =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);

/**
 * Local curriculum reference IDs (`hs-math:algebra`) are NOT valid FK values.
 * Map them back to their canonical curriculum title before the DB lookup; the
 * DB remains the sole source of the canonical topic UUID. Unknown or UUID
 * values return null so the caller keeps its existing behaviour.
 */
const canonicalTitleForLocalId = async (
  topicIdOrName: string | null | undefined,
  subjectId: string | null | undefined,
): Promise<string | null> => {
  if (!topicIdOrName || isUUID(topicIdOrName)) return null;
  // Loaded on demand: constants/topics.ts is 39 KB of curriculum data and
  // must not be pulled into the web entry chunk (perf:budget gate). The DB
  // remains the sole source of the canonical UUID; this only maps the local
  // reference id to its canonical curriculum title for the lookup.
  const { TOPICS } = await import('../constants/topics');
  const def = TOPICS.find(
    (topic) => topic.id === topicIdOrName && (!subjectId || topic.subject_id === subjectId),
  );
  return def?.title ?? null;
};

/** Canonical topic UUID derived from the same seed as the curriculum migrations. */
export const canonicalTopicId = (subjectId: string, title: string): string =>
  stableHashId(`${subjectId}|${title}`);

/**
 * Resolves a topic reference to its DB UUID.
 *
 * Priority:
 *   1. If topicIdOrName is already a valid UUID → return it immediately (no DB call)
 *   2. If topicIdOrName is a local stable ID (`hs-math:algebra`) → map to its
 *      canonical curriculum title via constants/topics.ts, then query the DB
 *   3. If topicIdOrName is a title → query topics WHERE title = ? AND subject_id = ?
 *   4. If nothing resolves → return null (caller decides how to handle)
 *
 * NEVER throws. Returns null on failure so callers can handle gracefully or
 * use resolveTopicIdOrThrow to block the write path.
 *
 * @param topicIdOrName  A DB UUID, a local stable ID (non-UUID), or a topic title string
 * @param subjectId      The subjects.id this topic belongs to
 */
export const resolveTopicId = async (
  topicIdOrName: string | null | undefined,
  subjectId: string | null | undefined,
): Promise<string | null> => {
  // 1. Short-circuit: already a UUID
  if (topicIdOrName && isUUID(topicIdOrName)) {
    if (__DEV__) console.log('[TOPIC RESOLVED] uuid passthrough', { topicIdOrName });
    return topicIdOrName;
  }

  // 2. Local stable IDs carry the FK-rejecting `subject:slug` shape. Resolve
  //    the canonical title first, then require the real DB row to exist.
  const sanitizedTitle = (await canonicalTitleForLocalId(topicIdOrName, subjectId))
    ?? topicIdOrName?.trim();
  if (!sanitizedTitle || !subjectId) {
    console.error('[ERROR] resolveTopicId: missing title or subjectId', { topicIdOrName, subjectId });
    return null;
  }

  try {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('topics')
      .select('id')
      .eq('subject_id', subjectId)
      .ilike('title', sanitizedTitle)
      .limit(1)
      .maybeSingle();

    if (error) {
      logSupabaseError('topics', 'select', error);
      console.error('[ERROR] resolveTopicId DB error', { title: sanitizedTitle, subjectId, error });
      return null;
    }

    if (data?.id) {
      if (__DEV__) console.log('[TOPIC RESOLVED] db lookup', { title: sanitizedTitle, id: data.id });
      return data.id;
    }

    console.error('[ERROR] resolveTopicId: topic not found in DB', { title: sanitizedTitle, subjectId });
    return null;
  } catch (err) {
    console.error('[ERROR] resolveTopicId: unexpected error', err);
    return null;
  }
};

/**
 * Strict variant: throws [FATAL] if resolution fails.
 * Use this in write paths (quiz_sessions, user_progress) where a null topic_id
 * must hard-stop the operation.
 */
export const resolveTopicIdOrThrow = async (
  topicIdOrName: string | null | undefined,
  subjectId: string | null | undefined,
): Promise<string> => {
  const resolved = await resolveTopicId(topicIdOrName, subjectId);
  if (!resolved) {
    throw new Error(
      `[DB WRITE FAILURE] resolveTopicId: "${topicIdOrName ?? 'unknown topic'}" was not found in the "${subjectId ?? 'unknown'}" curriculum. The write was blocked.`
    );
  }
  return resolved;
};
