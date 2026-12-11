/**
 * INDUSTRIALIST DOMAIN GRAPH (Sprint A, mechatronics track).
 *
 * Single shared source for the four industrial domain nodes. The union below
 * is the ONE `DomainNodeId` type: chunk/document metadata typing
 * (`lib/knowledge.ts`, `src/rag/documentProcessor.ts`,
 * `scripts/rag/governedImporter.ts`) references this type directly — never a
 * translated copy — so a node rename fails the build instead of silently
 * forking the taxonomy. No translation, no aliases.
 *
 * Pure structure: node ids and prerequisite edges only. Cycle detection is
 * the shared engine in `src/domain/learning/prerequisites.ts` (no new
 * engine, same reuse as the SWE skill graph).
 */
import {
  hasCycle,
  prerequisitesOf,
  type Edge,
} from '../learning/prerequisites';

/** The four industrial domain nodes. Literal ids; never translated. */
export type DomainNodeId =
  | 'cyber_physical'
  | 'machine_cell'
  | 'factory_ops'
  | 'enterprise_capital';

export const DOMAIN_NODES: readonly DomainNodeId[] = [
  'cyber_physical',
  'machine_cell',
  'factory_ops',
  'enterprise_capital',
];

/**
 * Runtime membership guard. Metadata arrives from JSON (import plans) and
 * untyped callers, so the shared union alone cannot reject a bad key —
 * every threading point validates through this guard and fails closed.
 */
export const isDomainNodeId = (value: unknown): value is DomainNodeId =>
  typeof value === 'string' && (DOMAIN_NODES as readonly string[]).includes(value);

/**
 * Canonical domain-node DAG: sensing/compute foundations feed the machine
 * cell, cells compose into factory operations, operations roll up to
 * enterprise capital decisions. Acyclic by construction; the test rejects a
 * cyclic fixture through the same engine.
 */
export const DOMAIN_EDGES: readonly Edge[] = [
  { from: 'cyber_physical', to: 'machine_cell' },
  { from: 'machine_cell', to: 'factory_ops' },
  { from: 'factory_ops', to: 'enterprise_capital' },
];

/** `true` when the given edges over the four nodes contain a cycle. */
export const industrialistHasCycle = (edges: readonly Edge[] = DOMAIN_EDGES): boolean =>
  hasCycle([...DOMAIN_NODES], [...edges]);

/** Direct prerequisite nodes of a domain node. */
export const industrialistPrerequisitesOf = (
  node: DomainNodeId,
  edges: readonly Edge[] = DOMAIN_EDGES,
): DomainNodeId[] =>
  prerequisitesOf(node, edges).filter(
    (id): id is DomainNodeId => (DOMAIN_NODES as readonly string[]).includes(id),
  );

/**
 * Ordered domain path from the DAG root to the given node (Sprint F).
 * Reuses the shared prerequisite engine; the walk is deterministic
 * (sorted prereqs) so the same node always yields the same path. The path
 * is carried in `learning_goals.data` and rendered by the existing
 * self-directed screens — no new table, portal, or engine.
 */
export const industrialistDomainPath = (
  node: DomainNodeId,
  edges: readonly Edge[] = DOMAIN_EDGES,
): DomainNodeId[] => {
  const chain: DomainNodeId[] = [node];
  let current = industrialistPrerequisitesOf(node, edges);
  while (current.length > 0) {
    const next = [...current].sort()[0];
    chain.unshift(next);
    current = industrialistPrerequisitesOf(next, edges);
  }
  return chain;
};
