/**
 * SWE B6 — project submissions route through the governed facade.
 *
 * Green-after proof: `submitProject` upserts on the natural key
 * (user_id, topic_id, title) via `governedWrite` and `listProjectSubmissions`
 * reads back through `governedQuery`, both with the signed-in owner's id.
 * Unauthenticated callers and invalid input fail closed before anything
 * reaches the database.
 *
 * Negative (red-before-green) controls: the service module must never import
 * a Supabase client or call `.from()` directly — if it is rewired to the raw
 * client, the assertions below fail. The database-level red control is the CI
 * `RLS_PROOF_UNHARDENED=1` matrix run: without the 20261209 policies the new
 * SPEC entry fails cross-owner/anon denial.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { governedQuery, governedWrite } = vi.hoisted(() => ({
  governedQuery: vi.fn(),
  governedWrite: vi.fn(),
}));

vi.mock('../../lib/governedIntelligence', () => ({
  governedQuery,
  governedWrite,
}));

import { listProjectSubmissions, submitProject } from '../../lib/projectSubmissions';

const USER_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const TOPIC_ID = '11111111-1111-4111-8111-111111111111';

/** Chainable governed-read builder resolving to `result` when awaited. */
const queryBuilder = (result: { data: unknown; error: unknown }) => {
  const builder: Record<string, unknown> = {};
  builder.eq = vi.fn(() => builder);
  builder.limit = vi.fn(() => builder);
  builder.order = vi.fn(() => builder);
  builder.maybeSingle = vi.fn(async () => result);
  builder.then = (resolve: (value: unknown) => void) => resolve(result);
  return builder;
};

const SAVED_ROW = {
  id: '22222222-2222-4222-8222-222222222222',
  user_id: USER_ID,
  topic_id: TOPIC_ID,
  title: 'Sorting visualizer',
  artifact_url: null,
  reflection: 'Implemented quicksort with a step counter.',
  status: 'submitted',
  score: null,
  created_at: '2026-12-08T00:00:00.000Z',
  updated_at: '2026-12-08T00:00:00.000Z',
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('B6 — submit proves readback for the signed-in learner', () => {
  it('upserts on the natural key through the facade, then reads the row back', async () => {
    governedWrite.mockResolvedValue(SAVED_ROW);
    governedQuery.mockReturnValue(queryBuilder({ data: [SAVED_ROW], error: null }));

    const saved = await submitProject({
      userId: USER_ID,
      topicId: TOPIC_ID,
      title: 'Sorting visualizer',
      reflection: 'Implemented quicksort with a step counter.',
    });

    expect(governedWrite).toHaveBeenCalledWith(
      'project_submissions',
      USER_ID,
      expect.objectContaining({
        user_id: USER_ID,
        topic_id: TOPIC_ID,
        title: 'Sorting visualizer',
        status: 'submitted',
      }),
      'upsert',
      { user_id: USER_ID, topic_id: TOPIC_ID, title: 'Sorting visualizer' },
    );
    expect(saved).toMatchObject({ id: SAVED_ROW.id, status: 'submitted' });

    const rows = await listProjectSubmissions(USER_ID);
    expect(governedQuery).toHaveBeenCalledWith(
      'project_submissions',
      expect.stringContaining('topic_id'),
      USER_ID,
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      user_id: USER_ID,
      topic_id: TOPIC_ID,
      title: 'Sorting visualizer',
    });
  });

  it('rejects invalid input before anything reaches the database', async () => {
    await expect(
      submitProject({ userId: USER_ID, topicId: TOPIC_ID, title: '  ', reflection: 'x' }),
    ).rejects.toThrow(/title/i);
    await expect(
      submitProject({ userId: USER_ID, topicId: TOPIC_ID, title: 'x'.repeat(201), reflection: 'x' }),
    ).rejects.toThrow(/200/);
    await expect(
      submitProject({ userId: USER_ID, topicId: '  ', title: 'T', reflection: 'x' }),
    ).rejects.toThrow(/topic/i);
    await expect(
      submitProject({ userId: USER_ID, topicId: TOPIC_ID, title: 'T' }),
    ).rejects.toThrow(/reflection or an artifact/i);
    expect(governedWrite).not.toHaveBeenCalled();
  });

  it('fails closed for unauthenticated callers on both paths', async () => {
    await expect(listProjectSubmissions('')).rejects.toThrow(/sign in/i);
    await expect(
      submitProject({ userId: '', topicId: TOPIC_ID, title: 'T', reflection: 'x' }),
    ).rejects.toThrow(/sign in/i);
    expect(governedQuery).not.toHaveBeenCalled();
    expect(governedWrite).not.toHaveBeenCalled();
  });

  it('fails closed with a visible reason when the read errors', async () => {
    governedQuery.mockReturnValue(
      queryBuilder({ data: null, error: { message: 'row-level security' } }),
    );
    await expect(listProjectSubmissions(USER_ID)).rejects.toThrow(/could not load/i);
  });

  it('fails closed with a visible reason when the write errors', async () => {
    governedWrite.mockRejectedValue(new Error('[DB WRITE FAILURE] denied'));
    await expect(
      submitProject({ userId: USER_ID, topicId: TOPIC_ID, title: 'T', reflection: 'x' }),
    ).rejects.toThrow(/could not save/i);
  });
});

describe('B6 — negative control: no direct database access from the service', () => {
  it('the service routes every touch through the governed facade', () => {
    const source = readFileSync(join(process.cwd(), 'lib/projectSubmissions.ts'), 'utf8');
    expect(source).toMatch(/from '.\/governedIntelligence'/);
    expect(source).not.toMatch(/@supabase\/supabase-js/);
    expect(source).not.toMatch(/from '\.\/supabase'/);
    expect(source).not.toMatch(/\.from\(\s*['"]project_submissions['"]\s*\)/);
  });
});
