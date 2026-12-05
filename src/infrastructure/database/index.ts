import { SupabaseClient, User } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';
import { PortalContextResolver } from '../contextResolver';
import { PortalType } from '../../types/canonical';
import { buildPortalScopedQuery, PortalScopedQueryInput } from './governedQueries';
import { executeGovernedWrite, GovernedWriteInput } from './governedWrites';
import { isPortalScoped, ownerColumnFor } from './tableGovernance';
import { assertPortalType } from './portalFilters';
import { GovernedPayload, TaxonomyScope } from './taxonomyGuards';
import type { RetrievalPolicy } from './retrievalPolicies';

export interface GovernedQueryRequest {
  table: string;
  columns: string;
  portalType?: PortalType;
  userId?: string;
  taxonomyScope?: TaxonomyScope;
}

/** Fail-closed signal for a backend that cannot be safely resolved. */
export class BackendUnavailableError extends Error {
  constructor(why = 'backend unavailable') {
    super(`[BACKEND UNAVAILABLE] ${why}`);
    this.name = 'BackendUnavailable';
  }
}

export class Database {
  /**
   * One runtime resolver. A mock is a test seam, never a production fallback:
   * production refuses both a leaked mock and a missing client.
   */
  static getClient(): SupabaseClient {
    const env = process.env.NODE_ENV;
    const prod = env === 'production';
    const test = !prod && (env === 'test' || !!process.env.VITEST);
    const dev = !prod && !test && process.env.EASYTUTOR_ALLOW_MOCK === '1';
    const mock = (globalThis as typeof globalThis & {
      __MOCK_SUPABASE_CLIENT__?: SupabaseClient | null;
    })?.__MOCK_SUPABASE_CLIENT__ ?? null;

    if (!mock && supabase) return supabase;
    if (mock && (test || dev)) return mock;
    throw new BackendUnavailableError();
  }

  static async getAuthenticatedUser(): Promise<User> {
    const client = this.getClient();
    const { data: { user }, error } = await client.auth.getUser();

    if (error || !user) {
      throw new Error('[GOVERNANCE ERROR] User not authenticated');
    }

    return user;
  }

  static async safeGetAuthenticatedUser(): Promise<User | null> {
    try {
      const client = this.getClient();
      const { data: { user }, error } = await client.auth.getUser();
      if (error || !user) return null;
      return user;
    } catch {
      return null;
    }
  }

  static governedQuery(request: GovernedQueryRequest) {
    // Only portal-scoped tables need the ambient portal. A profile read is one
    // row per user and must work before onboarding has selected a mode.
    const portalType = request.portalType
      ?? (isPortalScoped(request.table)
        ? PortalContextResolver.resolve().portal_type
        : undefined);
    const input: PortalScopedQueryInput = {
      table: request.table,
      columns: request.columns,
      portalType,
      userId: request.userId,
      taxonomyScope: request.taxonomyScope,
    };

    return buildPortalScopedQuery(this.getClient(), input);
  }

  /**
   * Governed RPC boundary for retrieval. The caller supplies the already-built
   * retrieval policy; this method resolves the active portal, refuses a policy
   * that belongs to a different portal, and asserts an authenticated owner
   * before letting the RPC rely on RLS / auth.uid().
   */
  static async governedRetrieval<T>(
    rpc: 'match_document_chunks' | 'search_document_chunks_fts',
    args: Record<string, unknown>,
    policy: RetrievalPolicy,
  ): Promise<{ data: T | null; error: { message: string } | null }> {
    const active = PortalContextResolver.resolve();
    if (active.portal_type !== policy.portalType) {
      throw new Error(
        `[GOVERNANCE ERROR] Retrieval policy portal ${policy.portalType} does not match active portal ${active.portal_type}.`,
      );
    }
    const user = await this.getAuthenticatedUser();
    if (!user.id) throw new Error('[GOVERNANCE ERROR] Retrieval requires an authenticated owner.');

    const { data, error } = await this.getClient().rpc(rpc, args);
    return { data: data as T | null, error: error as { message: string } | null };
  }

  /** Governed chapter list for the active portal and authenticated learner. */
  static async governedChapters(taxonomyScope: string): Promise<{
    data: Array<{ metadata: unknown }> | null;
    error: unknown;
  }> {
    const context = PortalContextResolver.resolve();
    const user = await this.getAuthenticatedUser();
    const result = await buildPortalScopedQuery(this.getClient(), {
      table: 'document_chunks',
      columns: 'metadata',
      portalType: context.portal_type,
      userId: user.id,
      taxonomyScope: {
        taxonomyScope,
        curriculumScope: context.curriculum_scope,
      },
    }).eq('taxonomy_scope', taxonomyScope);

    return result as unknown as { data: Array<{ metadata: unknown }> | null; error: unknown };
  }

  /**
   * Delete only rows owned by the authenticated learner. The caller cannot
   * supply a user id, so this boundary cannot be used to target another
   * learner's data. Portal filtering is deliberately absent: erasure covers
   * the learner's rows in every portal.
   */
  static async governedDelete(table: string): Promise<void> {
    const user = await this.getAuthenticatedUser();
    const ownerColumn = ownerColumnFor(table);
    if (!ownerColumn) {
      throw new Error(
        `[GOVERNANCE ERROR] Table "${table}" has no owner column; refusing to delete rows.`,
      );
    }
    const { error } = await this.getClient().from(table).delete().eq(ownerColumn, user.id);
    if (error) throw new Error(`[DB DELETE FAILURE] [${table}] ${error.message}`);
  }

  /**
   * Delete a bounded set of `document_chunks` rows that belong to one owner,
   * one portal and one document.
   *
   * Fail-closed contract:
   * - an owner, a portal and a document id are required; an unscoped call throws;
   * - the supplied owner must be the authenticated user, so a caller cannot
   *   target another learner;
   * - ids are de-duplicated and sent in batches of at most 100 per request;
   * - deleting an already-absent id is a no-op (PostgREST returns a count of 0);
   * - RLS (`et_owner_delete` on `document_chunks`, owner `user_id`) remains the
   *   database-level backstop.
   */
  static async governedDeleteDocumentChunks(input: {
    userId: string;
    portalType: PortalType;
    documentId: string;
    ids: readonly string[];
  }): Promise<number> {
    const portalType = assertPortalType(input.portalType);

    if (!input.userId) {
      throw new Error('[GOVERNANCE ERROR] Chunk delete requires an owner; refusing an unscoped delete.');
    }
    if (!input.documentId) {
      throw new Error('[GOVERNANCE ERROR] Chunk delete requires a document id; refusing an unscoped delete.');
    }

    const ownerColumn = ownerColumnFor('document_chunks');
    if (!ownerColumn) {
      throw new Error(
        '[GOVERNANCE ERROR] "document_chunks" has no owner column; refusing to delete chunks.',
      );
    }

    const user = await this.getAuthenticatedUser();
    if (user.id !== input.userId) {
      throw new Error(
        '[GOVERNANCE ERROR] Chunk delete owner does not match the authenticated user; refusing to delete.',
      );
    }

    const uniqueIds = [...new Set(input.ids.filter((id) => Boolean(id)))];
    if (uniqueIds.length === 0) return 0;

    const client = this.getClient();
    let deleted = 0;
    for (let offset = 0; offset < uniqueIds.length; offset += 100) {
      const batch = uniqueIds.slice(offset, offset + 100);
      const { error, count } = await client
        .from('document_chunks')
        .delete({ count: 'exact' })
        .eq(ownerColumn, user.id)
        .eq('portal_type', portalType)
        .eq('document_id', input.documentId)
        .in('id', batch);
      if (error) {
        throw new Error(`[DB DELETE FAILURE] [document_chunks] ${error.message}`);
      }
      // A driver that omits the count still deleted the rows it was given;
      // an id that was already absent is a no-op.
      deleted += count ?? batch.length;
    }
    return deleted;
  }

  static async governedWrite<T>(
    table: string,
    payload: GovernedPayload | readonly GovernedPayload[],
    options: Partial<Pick<GovernedWriteInput, 'action' | 'portalType' | 'userId' | 'matchFields'>> = {},
  ): Promise<T> {
    // Same boundary rule as reads: profiles and other per-user singletons do
    // not carry portal_type, so they must not require a selected portal.
    const portalType = options.portalType
      ?? (isPortalScoped(table) ? PortalContextResolver.resolve().portal_type : undefined);
    const user = options.userId ? { id: options.userId } : await this.getAuthenticatedUser();

    return executeGovernedWrite<T>(this.getClient(), {
      table,
      payload,
      action: options.action,
      matchFields: options.matchFields,
      portalType,
      userId: user.id,
    });
  }
}

export * from './governedQueries';
export * from './governedWrites';
export * from './portalFilters';
export * from './retrievalPolicies';
export * from './tableGovernance';
export * from './taxonomyGuards';
export { validateCanonicalID } from '../../knowledge/taxonomies';
