/**
 * Multi-row governed writes against the real PostgREST response shape.
 *
 * `mockSupabase` insert/upsert are plain promises without `.select()`, so they
 * cannot detect the real supabase-js chain `.insert(rows).select().single()`.
 * On the real local/hosted stack PostgREST rejects that chain with 406
 * "Cannot coerce the result to a single JSON object" (PGRST116). Sprint 126
 * removed the swallow-and-continue catch around `getQuizBatch`, exposing this
 * latent defect as a failing quiz start on the real e2e path
 * (`tests/e2e/automotiveFlow.demo.spec.ts:294`).
 *
 * These tests exercise the real `executeGovernedWrite` boundary with a
 * PostgREST-faithful builder: `.select()` returns all rows, while `.single()`
 * rejects multi-row results exactly as PostgREST does.
 */
import { describe, expect, it } from 'vitest';
import { executeGovernedWrite } from '../../src/infrastructure/database/governedWrites';
import { resetActivePortalContext } from '../../src/infrastructure/portalContext';

type Row = Record<string, unknown>;

function postgrestClient() {
  const stored: Row[] = [];
  let singleCalls = 0;
  let nextError: { message: string } | null = null;

  const makeMutation = (payload: Row | Row[]) => {
    const rows = Array.isArray(payload) ? payload : [payload];
    const selectable = () => {
      const result = (): { data: Row[] | Row | null; error: { message: string } | null } =>
        nextError ? { data: null, error: nextError } : { data: rows, error: null };
      return {
        then: (resolve: (v: unknown) => void, reject?: (e: unknown) => void) =>
          Promise.resolve(result()).then(resolve, reject),
        single: async () => {
          singleCalls++;
          if (nextError) return { data: null, error: nextError };
          if (rows.length !== 1) {
            return {
              data: null,
              error: { message: 'Cannot coerce the result to a single JSON object (PGRST116)' },
            };
          }
          return { data: rows[0], error: null };
        },
      };
    };
    return { select: selectable, then: (resolve: (v: unknown) => void) => resolve({ data: rows, error: nextError }) };
  };

  const client = {
    from: () => ({
      insert: (payload: Row | Row[]) => {
        if (!nextError) stored.push(...(Array.isArray(payload) ? payload : [payload]));
        return makeMutation(payload);
      },
      upsert: (payload: Row | Row[]) => {
        if (!nextError) stored.push(...(Array.isArray(payload) ? payload : [payload]));
        return makeMutation(payload);
      },
    }),
  };

  return {
    client,
    stored,
    get singleCalls() { return singleCalls; },
    failNext: (message: string) => { nextError = { message }; },
  };
}

const rows = (n: number): Row[] =>
  Array.from({ length: n }, (_, i) => ({
    user_id: 'user-1',
    topic_id: '525293cf-c922-44a5-8b70-676a1c748865',
    question_text: `Question ${i + 1}`,
  }));

describe('executeGovernedWrite — real PostgREST mutation shape', () => {
  it('persists a multi-row quiz_sessions insert without calling .single()', async () => {
    resetActivePortalContext();
    const db = postgrestClient();

    const result = await executeGovernedWrite<Row[]>(db.client as never, {
      table: 'quiz_sessions',
      userId: 'user-1',
      payload: rows(5),
      action: 'insert',
      portalType: 'university',
    });

    expect(result).toHaveLength(5);
    expect(db.stored).toHaveLength(5);
    expect(db.singleCalls).toBe(0);
  });

  it('surfaces a multi-row FK failure instead of swallowing it', async () => {
    resetActivePortalContext();
    const db = postgrestClient();
    db.failNext('insert or update on table "quiz_sessions" violates foreign key constraint "quiz_sessions_topic_id_fkey"');

    await expect(executeGovernedWrite(db.client as never, {
      table: 'quiz_sessions',
      userId: 'user-1',
      payload: rows(5),
      action: 'insert',
      portalType: 'university',
    })).rejects.toThrow(/\[DB WRITE FAILURE\] \[quiz_sessions\]/);

    expect(db.stored).toHaveLength(0);
  });

  it('keeps .single() for single-row inserts', async () => {
    resetActivePortalContext();
    const db = postgrestClient();

    await executeGovernedWrite(db.client as never, {
      table: 'quiz_sessions',
      userId: 'user-1',
      payload: rows(1)[0],
      action: 'insert',
      portalType: 'university',
    });

    expect(db.stored).toHaveLength(1);
    expect(db.singleCalls).toBe(1);
  });

  it('persists a multi-row upsert without calling .single()', async () => {
    resetActivePortalContext();
    const db = postgrestClient();

    const result = await executeGovernedWrite<Row[]>(db.client as never, {
      table: 'quiz_sessions',
      userId: 'user-1',
      payload: rows(3),
      action: 'upsert',
      portalType: 'university',
      matchFields: { user_id: 'user-1', topic_id: rows(1)[0].topic_id },
    });

    expect(result).toHaveLength(3);
    expect(db.stored).toHaveLength(3);
    expect(db.singleCalls).toBe(0);
  });
});
