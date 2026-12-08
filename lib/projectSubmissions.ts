/**
 * SWE B6 — learner project submissions, governed end to end.
 *
 * Every database touch goes through the `lib/governedIntelligence.ts` facade
 * (`governedQuery`/`governedWrite` with the resolved portal), never a direct
 * Supabase call — Constitution Article III, ADR-006. The table is registered
 * in `TABLE_GOVERNANCE` as `{ ownerColumn: 'user_id', portalScoped: false }`,
 * so the facade stamps/filters `user_id` and skips the portal predicate.
 *
 * Submissions are portfolio evidence rows (application + transfer dimension):
 * each row carries provenance (`user_id`, `topic_id`, `status`, `score`) that
 * the portfolio view reads back through the same governed path.
 */
import { governedQuery, governedWrite } from './governedIntelligence';

export type SubmissionStatus = 'draft' | 'submitted' | 'reviewed';

export interface ProjectSubmission {
  id: string;
  user_id: string;
  topic_id: string;
  title: string;
  artifact_url: string | null;
  reflection: string | null;
  status: SubmissionStatus;
  score: number | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface SubmitProjectInput {
  userId: string;
  topicId: string;
  title: string;
  artifactUrl?: string;
  reflection?: string;
}

const STATUSES: readonly SubmissionStatus[] = ['draft', 'submitted', 'reviewed'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseSubmissions(value: unknown): ProjectSubmission[] {
  if (!Array.isArray(value)) {
    throw new Error('The submissions response was not a list.');
  }
  return value.map((entry, index) => {
    if (
      !isRecord(entry)
      || typeof entry.id !== 'string'
      || typeof entry.user_id !== 'string'
      || typeof entry.topic_id !== 'string'
      || typeof entry.title !== 'string'
      || (entry.artifact_url != null && typeof entry.artifact_url !== 'string')
      || (entry.reflection != null && typeof entry.reflection !== 'string')
      || typeof entry.status !== 'string'
      || !STATUSES.includes(entry.status as SubmissionStatus)
      || (entry.score != null && typeof entry.score !== 'number')
    ) {
      throw new Error(`The submissions response contains an invalid row at index ${index + 1}.`);
    }
    return {
      id: entry.id,
      user_id: entry.user_id,
      topic_id: entry.topic_id,
      title: entry.title,
      artifact_url: (entry.artifact_url as string | null) ?? null,
      reflection: (entry.reflection as string | null) ?? null,
      status: entry.status as SubmissionStatus,
      score: (entry.score as number | null) ?? null,
      created_at: typeof entry.created_at === 'string' ? entry.created_at : null,
      updated_at: typeof entry.updated_at === 'string' ? entry.updated_at : null,
    };
  });
}

function requireOwner(userId: string): string {
  if (!userId) {
    throw new Error('Sign in before opening your project submissions.');
  }
  return userId;
}

/**
 * List the signed-in learner's own submissions, newest first.
 * Fail-closed: an unauthenticated caller or a read error never returns
 * another learner's rows — it throws with a visible reason.
 */
export async function listProjectSubmissions(
  userId: string,
): Promise<ProjectSubmission[]> {
  requireOwner(userId);

  const { data, error } = await governedQuery(
    'project_submissions',
    'id,user_id,topic_id,title,artifact_url,reflection,status,score,created_at,updated_at',
    userId,
  )
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(`Could not load your project submissions: ${error.message}`);
  }

  return parseSubmissions(data);
}

/**
 * Create (or re-submit) a project submission. Idempotent on the natural key
 * (user_id, topic_id, title): re-submitting the same title for the same topic
 * updates the existing row instead of duplicating it. Input is validated
 * before anything reaches the database; failures are thrown, never silently
 * dropped (Constitution Article II).
 */
export async function submitProject(input: SubmitProjectInput): Promise<ProjectSubmission> {
  const userId = requireOwner(input.userId);
  const topicId = input.topicId.trim();
  const title = input.title.trim();
  const artifactUrl = input.artifactUrl?.trim() ?? '';
  const reflection = input.reflection?.trim() ?? '';

  if (!topicId) throw new Error('Choose a topic for this submission.');
  if (!title) throw new Error('Add a title for this submission.');
  if (title.length > 200) throw new Error('Keep the title to 200 characters or fewer.');
  if (!reflection && !artifactUrl) {
    throw new Error('Add a reflection or an artifact link before submitting.');
  }

  let saved: unknown;
  try {
    saved = await governedWrite<unknown>(
      'project_submissions',
      userId,
      {
        user_id: userId,
        topic_id: topicId,
        title,
        artifact_url: artifactUrl || null,
        reflection: reflection || null,
        status: 'submitted',
        updated_at: new Date().toISOString(),
      },
      'upsert',
      { user_id: userId, topic_id: topicId, title },
    );
  } catch (failure) {
    const reason = failure instanceof Error ? failure.message : 'Submission failed.';
    throw new Error(`Could not save your submission: ${reason}`, { cause: failure });
  }

  const rows = parseSubmissions(Array.isArray(saved) ? saved : [saved]);
  const first = rows[0];
  if (!first) {
    throw new Error('Could not save your submission: the database returned no row.');
  }
  return first;
}
