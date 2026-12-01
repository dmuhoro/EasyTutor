// Application wiring for the evidence boundary.
// The only place where the domain/infrastructure contracts meet the real Supabase client.
// All access routes through Database.getClient() so production rejects leaked mocks
// and tests use the injected mock consistently (Governance: no direct Supabase writes
// from UI or domain code).
import { Database } from '../database';
import type { EvidenceClient } from './evidenceClient';
import { createSupabaseEvidenceWriter } from './supabaseEvidenceWriter';
import { createSupabaseEvidenceRepository } from './supabaseEvidenceRepository';

export function getEvidenceClient(): EvidenceClient | null {
  try {
    return Database.getClient() as unknown as EvidenceClient;
  } catch {
    return null;
  }
}

export const supabaseEvidenceWriter = createSupabaseEvidenceWriter(getEvidenceClient);
export const supabaseEvidenceRepository = createSupabaseEvidenceRepository(getEvidenceClient);

export * from './evidenceClient';
export * from './supabaseEvidenceWriter';
export * from './supabaseEvidenceRepository';
