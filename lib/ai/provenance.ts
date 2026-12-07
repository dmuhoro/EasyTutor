import type { ContentSensitivity } from './providerSelection';

/**
 * Provenance is a property of the *payload*, never of the caller's intent.
 *
 * Any retrieved learner-private chunk makes the whole request private, so the
 * provenance gate (`selectProvider`) can only ever choose the local rail (or
 * refuse). An empty grounding block is generic, public content and keeps the
 * hosted rail eligible.
 *
 * Every grounded path (tutor, study, quiz, and the offline-queue replay) must
 * derive its sensitivity with these helpers rather than guessing, so a new
 * call site cannot silently default to `public` while carrying private text.
 */
export const sensitivityForChunks = (chunks: readonly unknown[]): ContentSensitivity =>
  chunks.length > 0 ? 'private' : 'public';

/**
 * The same rule for a pre-rendered grounding block (e.g. the study system
 * prompt or a replayed offline request). A non-empty block means private
 * document text was included.
 */
export const sensitivityForGrounding = (
  groundingBlock: string | null | undefined,
): ContentSensitivity =>
  groundingBlock != null && groundingBlock.trim().length > 0 ? 'private' : 'public';
