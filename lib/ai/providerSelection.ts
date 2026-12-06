/**
 * Single source of truth for model-provider selection.
 *
 * This module is deliberately pure: no platform checks, no settings reads, no
 * network probes and no Supabase calls. Callers pass in the facts; this function
 * makes the decision. The impure resolver that gathers those facts lives beside
 * it in `providerResolver.ts`, so every live path can share one decision.
 *
 * Precedence (EPIC M1 T2): hosted proxy → enabled/reachable Ollama → offline.
 */

export type ModelProvider = 'hosted_proxy' | 'local_ollama' | 'offline';

/**
 * Provenance of the request content, independent of the caller's intent.
 *
 * `private` means the payload contains learner-owned / copyrighted material
 * (imported notes, retrieved private chunks, personal documents). Such content
 * must never be sent to a hosted model, no matter which screen or action
 * triggered the call. `public` is generic curriculum content that may use the
 * hosted rail when it is available.
 */
export type ContentSensitivity = 'public' | 'private';

export interface ProviderSelectionContext {
  /** Whether a hosted network call is permitted at all. */
  online: boolean;
  /** Hosted proxy is configured and the learner has a session token. */
  hostedReady: boolean;
  /** Local mode is explicitly enabled and the URL is permitted for this runtime. */
  localEnabled: boolean;
  /** The enabled local model server answered its reachability probe. */
  localReachable: boolean;
  /** Provenance of the content. Private content is local-only, always. */
  contentSensitivity: ContentSensitivity;
}

export type ProviderSelectionReason =
  | 'hosted-proxy-ready'
  | 'local-ollama-opted-in-and-reachable'
  | 'local-only-private-content'
  | 'offline-no-network'
  | 'offline-hosted-unavailable'
  | 'offline-private-content-no-local';

export interface ProviderSelection {
  provider: ModelProvider;
  reason: ProviderSelectionReason;
}

/**
 * Decide which model rail may be used. Never performs I/O; never falls through
 * to a rail whose preconditions were not supplied by the caller.
 *
 * The provenance gate is checked first and is absolute: a private request can
 * only ever resolve to the local rail or offline. It can never reach the
 * hosted proxy even when hosted is ready, because sending private content to a
 * third party is the failure this boundary exists to prevent.
 */
export function selectProvider(context: ProviderSelectionContext): ProviderSelection {
  const localUsable = context.localEnabled && context.localReachable;

  if (context.contentSensitivity === 'private') {
    if (localUsable) {
      return { provider: 'local_ollama', reason: 'local-only-private-content' };
    }
    return { provider: 'offline', reason: 'offline-private-content-no-local' };
  }

  if (context.online && context.hostedReady) {
    return { provider: 'hosted_proxy', reason: 'hosted-proxy-ready' };
  }
  if (localUsable) {
    return { provider: 'local_ollama', reason: 'local-ollama-opted-in-and-reachable' };
  }
  if (!context.online) {
    return { provider: 'offline', reason: 'offline-no-network' };
  }
  return { provider: 'offline', reason: 'offline-hosted-unavailable' };
}
