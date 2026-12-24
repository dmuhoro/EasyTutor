import { SupabaseClient } from '@supabase/supabase-js';
import { PortalType } from '../../types/canonical';
import { assertPortalType } from './portalFilters';
import { assertPayloadOwnership, GovernedPayload } from './taxonomyGuards';
import { isPortalScoped, ownerColumnFor } from './tableGovernance';

export interface GovernedWriteInput {
  table: string;
  /** Required only for portal-scoped tables; non-portal tables ignore it. */
  portalType?: PortalType;
  userId: string;
  payload: GovernedPayload | readonly GovernedPayload[];
  action?: 'insert' | 'upsert' | 'update';
  matchFields?: Record<string, unknown>;
}

interface WriteResult<T> {
  data: T | null;
  error: { message: string } | null;
}

interface SelectableMutation<T> {
  // PostgREST's select() returns a thenable builder; `.single()` must only be
  // used for single-row mutations. Calling it on a multi-row insert/upsert
  // makes PostgREST fail with 406 "Cannot coerce the result to a single JSON
  // object" (PGRST116), which previously surfaced as a swallowed fallback.
  select: () => Promise<WriteResult<T>> & {
    single: () => Promise<WriteResult<T>>;
  };
}

const isSelectableMutation = <T>(value: unknown): value is SelectableMutation<T> => (
  typeof value === 'object'
  && value !== null
  && 'select' in value
  && typeof (value as { select?: unknown }).select === 'function'
);

const identityColumnForTable = (table: string): string => {
  const ownerColumn = ownerColumnFor(table);
  if (!ownerColumn) {
    throw new Error(
      `[GOVERNANCE ERROR] Table "${table}" has no owner column; refusing to write user data into it.`,
    );
  }
  return ownerColumn;
};

const stampPayload = (
  payload: GovernedPayload | readonly GovernedPayload[],
  portalType: PortalType | undefined,
  userId: string,
  table: string,
): GovernedPayload | GovernedPayload[] => {
  const identityColumn = identityColumnForTable(table);
  const rows = Array.isArray(payload) ? payload : [payload];
  const portalScoped = isPortalScoped(table);
  const stamped = rows.map((row) => ({
    ...row,
    [identityColumn]: (row as Record<string, unknown>)[identityColumn] ?? userId,
    ...(portalScoped ? { portal_type: assertPortalType(portalType) } : {}),
  }));

  return Array.isArray(payload) ? stamped : stamped[0];
};

export const executeGovernedWrite = async <T>(
  client: SupabaseClient,
  input: GovernedWriteInput,
): Promise<T> => {
  // A profile row is one per user, not one per portal. Requiring a portal here
  // blocked the pre-onboarding profile create before the learner had chosen a
  // mode; portal-scoped tables still fail closed without one.
  const portalType = isPortalScoped(input.table)
    ? assertPortalType(input.portalType)
    : undefined;

  if (portalType) assertPayloadOwnership(portalType, input.payload);

  const payload = stampPayload(input.payload, portalType, input.userId, input.table);
  const action = input.action ?? 'upsert';
  const builder = client.from(input.table);

  if (action === 'update') {
    if (Array.isArray(input.payload)) {
      throw new Error('[GOVERNANCE ERROR] Governed update requires a single row object.');
    }
    const identityColumn = identityColumnForTable(input.table);
    const updateBody = { ...(payload as Record<string, unknown>) };
    delete updateBody[identityColumn];
    if (Object.keys(updateBody).length === 0) {
      throw new Error('[GOVERNANCE ERROR] Governed update requires at least one column to update.');
    }
    let query = builder.update(updateBody).eq(identityColumn, input.userId);
    if (portalType) {
      query = query.eq('portal_type', portalType);
    }
    const result = isSelectableMutation<T>(query)
      ? await query.select().single()
      : await query as WriteResult<T>;
    if (result.error) {
      throw new Error(`[DB WRITE FAILURE] [${input.table}] ${result.error.message}`);
    }
    return result.data as T;
  }

  const mutation = action === 'insert'
    ? builder.insert(payload)
    : builder.upsert(payload, input.matchFields
      ? { onConflict: Object.keys(input.matchFields).join(',') }
      : undefined);
  const result = isSelectableMutation<T>(mutation)
    ? (Array.isArray(payload)
      ? await mutation.select()
      : await mutation.select().single())
    : await mutation as WriteResult<T>;

  if (result.error) {
    throw new Error(`[DB WRITE FAILURE] [${input.table}] ${result.error.message}`);
  }

  return result.data as T;
};
