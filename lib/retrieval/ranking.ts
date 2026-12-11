import type { DomainNodeId } from '../../src/domain/industrialist/graph';
import type { MechatronicsTier } from '../../src/knowledge/taxonomies/mechatronics';

export interface RetrievalChunk {
  content: string;
  similarity: number;
  metadata?: Record<string, unknown>;
}

/**
 * Tier / domain boost for retrieval weighting (Sprint E).
 *
 * Pure reorder only: matching chunks gain a bounded similarity bonus so
 * imports tagged by the Sprint D selectors surface first. It never adds,
 * removes, or fabricates chunks — `rankAndFilterChunks` still decides what
 * survives. Unknown or forged metadata values simply never match.
 */
export interface TierDomainBoost {
  tier?: MechatronicsTier;
  domainNode?: DomainNodeId;
  /** Per-match bonus. Defaults to 0.1, clamped to [0, 0.3]. */
  amount?: number;
}

const DEFAULT_BOOST_AMOUNT = 0.1;
const MAX_BOOST_AMOUNT = 0.3;

export const weightChunksByTierAndDomain = (
  chunks: RetrievalChunk[],
  boost: TierDomainBoost = {},
): RetrievalChunk[] => {
  if (boost.tier === undefined && boost.domainNode === undefined) return chunks;
  const requested = Number(boost.amount ?? DEFAULT_BOOST_AMOUNT);
  const amount = Math.min(Math.max(Number.isFinite(requested) ? requested : 0, 0), MAX_BOOST_AMOUNT);
  if (amount === 0) return chunks;
  return chunks.map((chunk) => {
    const metadata = chunk.metadata;
    let bonus = 0;
    if (boost.tier !== undefined && metadata?.tier === boost.tier) bonus += amount;
    if (boost.domainNode !== undefined && metadata?.domainNode === boost.domainNode) bonus += amount;
    return bonus === 0 ? chunk : { ...chunk, similarity: chunk.similarity + bonus };
  });
};

/**
 * Ranks and filters retrieved chunks to ensure semantic continuity and quality.
 */
export const rankAndFilterChunks = (
  chunks: RetrievalChunk[],
  minSimilarity = 0.4,
  maxChunks = 5
): RetrievalChunk[] => {
  // 1. Filter by minimum similarity
  let filtered = chunks.filter((c) => c.similarity >= minSimilarity);

  // 2. Deduplicate based on content
  const seen = new Set<string>();
  filtered = filtered.filter((c) => {
    if (seen.has(c.content)) return false;
    seen.add(c.content);
    return true;
  });

  // 3. Sort by original document order if metadata.index is present
  // This preserves semantic continuity when chunks are from the same document.
  filtered.sort((a, b) => {
    const leftIndex = typeof a.metadata?.index === 'number' ? a.metadata.index : null;
    const rightIndex = typeof b.metadata?.index === 'number' ? b.metadata.index : null;
    if (leftIndex !== null && rightIndex !== null) {
      return leftIndex - rightIndex;
    }
    return b.similarity - a.similarity;
  });

  return filtered.slice(0, maxChunks);
};

/**
 * Assembles a clean context string from ranked chunks.
 */
export const assembleContext = (chunks: RetrievalChunk[]): string => {
  return chunks
    .map((c, i) => `[Segment ${i + 1}]:\n${c.content}`)
    .join('\n\n---\n\n');
};
