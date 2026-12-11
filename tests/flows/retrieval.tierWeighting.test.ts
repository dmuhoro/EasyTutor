import { describe, expect, it, vi } from 'vitest';
import { mockSupabase, TEST_USER_ID } from '../utils/mockSupabase';
import {
  rankAndFilterChunks,
  weightChunksByTierAndDomain,
  type RetrievalChunk,
} from '../../lib/retrieval/ranking';
import { retrieveRelevantChunks } from '../../lib/retrieval';
import { setActivePortalContext } from '../../src/infrastructure/portalContext';
import { selectProvider } from '../../lib/ai/providerSelection';
import { sensitivityForChunks } from '../../lib/ai/provenance';

// FTS-first path: no embedding model is needed (ADR-009).
vi.mock('../../lib/embeddings', () => ({
  generateEmbedding: vi.fn(async () => []),
}));

const chunk = (content: string, similarity: number, metadata?: Record<string, unknown>): RetrievalChunk =>
  metadata === undefined ? { content, similarity } : { content, similarity, metadata };

describe('tier/domain retrieval weighting (Sprint E)', () => {
  it('passes chunks through unchanged when no boost is given (backward compatible)', () => {
    const chunks = [
      chunk('b', 0.9, { tier: 'diploma' }),
      chunk('a', 0.8),
    ];
    const out = weightChunksByTierAndDomain(chunks);
    expect(out).toEqual(chunks);
    const explicit = weightChunksByTierAndDomain(chunks, {});
    expect(explicit).toEqual(chunks);
  });

  it('lifts a tier-matching chunk above a higher-similarity non-match', () => {
    const chunks = [
      chunk('generic', 0.9),
      chunk('plc notes', 0.85, { tier: 'diploma', domainNode: 'factory_ops' }),
    ];
    // Weighting adjusts scores in place (map order preserved); the ranker
    // does the sorting. Assert both halves of that contract.
    const [generic, plc] = weightChunksByTierAndDomain(chunks, { tier: 'diploma' });
    expect(generic.content).toBe('generic');
    expect(generic.similarity).toBeCloseTo(0.9, 5);
    expect(plc.content).toBe('plc notes');
    expect(plc.similarity).toBeCloseTo(0.95, 5);

    const [ranked] = rankAndFilterChunks(
      weightChunksByTierAndDomain(chunks, { tier: 'diploma' }),
      0.4,
      5,
    );
    expect(ranked.content).toBe('plc notes');
  });

  it('stacks tier and domain matches with a bounded bonus', () => {
    const chunks = [chunk('x', 0.7, { tier: 'diploma', domainNode: 'factory_ops' })];
    const [weighted] = weightChunksByTierAndDomain(chunks, {
      tier: 'diploma',
      domainNode: 'factory_ops',
    });
    expect(weighted.similarity).toBeCloseTo(0.9, 5);

    const [capped] = weightChunksByTierAndDomain(chunks, {
      tier: 'diploma',
      domainNode: 'factory_ops',
      amount: 10,
    });
    expect(capped.similarity).toBeCloseTo(1.3, 5);

    const [zeroed] = weightChunksByTierAndDomain(chunks, {
      tier: 'diploma',
      amount: 0,
    });
    expect(zeroed.similarity).toBe(0.7);
  });

  it('ignores forged or missing metadata values without throwing', () => {
    const chunks = [
      chunk('forged', 0.8, { tier: 'masters', domainNode: 'engine_room' }),
      chunk('bare', 0.75),
      chunk('no-meta', 0.7),
    ];
    const out = weightChunksByTierAndDomain(chunks, { tier: 'diploma', domainNode: 'factory_ops' });
    expect(out.map((c) => c.content)).toEqual(['forged', 'bare', 'no-meta']);
    expect(out.map((c) => c.similarity)).toEqual([0.8, 0.75, 0.7]);
  });

  it('control: the ranker alone does not reorder by tier (weighting does the work)', () => {
    const chunks = [
      chunk('generic', 0.9),
      chunk('plc notes', 0.8, { tier: 'diploma' }),
    ];
    const [first] = rankAndFilterChunks(chunks, 0.4, 5);
    expect(first.content).toBe('generic');
  });

  it('boosts tier-tagged chunks through the real FTS retrieval path', async () => {
    mockSupabase.reset();
    setActivePortalContext({ learningMode: 'university', userId: TEST_USER_ID });
    mockSupabase.setRpcResult('search_document_chunks_fts', [
      { content: 'generic workshop text', metadata: {}, rank: 0.9 },
      {
        content: 'ladder logic seals in',
        metadata: { tier: 'diploma', domainNode: 'factory_ops', sourceStatus: 'USER_PRIVATE' },
        rank: 0.5,
      },
    ]);

    const results = await retrieveRelevantChunks(
      'ladder logic',
      {
        portal_type: 'university',
        curriculum_scope: 'USER_PRIVATE',
        taxonomy_scope: 'UNI-IMT-DIP-PLC',
        mastery_level: 0,
        user_goal: 'ladder logic',
        active_path: ['UNI-IMT-DIP-PLC'],
      },
      { boost: { tier: 'diploma', domainNode: 'factory_ops' } },
    );

    expect(results.length).toBeGreaterThan(0);
    expect(results[0].content).toBe('ladder logic seals in');
  });
});

describe('ADR-009 — tier-tagged private grounding never reaches hosted (Sprint E)', () => {
  const privateChunks = [
    {
      content: 'ladder logic seals in',
      similarity: 0.9,
      metadata: {
        tier: 'diploma',
        domainNode: 'factory_ops',
        sourceStatus: 'USER_PRIVATE',
        provenance: 'user_imported',
      },
    },
  ];

  it('derives private provenance from tier-tagged chunks', () => {
    expect(sensitivityForChunks(privateChunks)).toBe('private');
    expect(sensitivityForChunks([])).toBe('public');
  });

  it('never selects hosted_proxy for private content across the full condition matrix', () => {
    for (const online of [true, false]) {
      for (const hostedReady of [true, false]) {
        for (const localEnabled of [true, false]) {
          for (const localReachable of [true, false]) {
            const selection = selectProvider({
              online,
              hostedReady,
              localEnabled,
              localReachable,
              contentSensitivity: sensitivityForChunks(privateChunks),
            });
            expect(selection.provider).not.toBe('hosted_proxy');
            expect(['local_ollama', 'offline']).toContain(selection.provider);
          }
        }
      }
    }
  });

  it('tripwire: the default (unthreaded) sensitivity can select hosted when ready', () => {
    // Pins that the threading — not the gate default — carries the
    // protection. A grounded caller that forgets contentSensitivity:'private'
    // is eligible for hosted; the tutor/study/quiz paths must not forget.
    const selection = selectProvider({
      online: true,
      hostedReady: true,
      localEnabled: true,
      localReachable: true,
      contentSensitivity: 'public',
    });
    expect(selection.provider).toBe('hosted_proxy');
  });
});
