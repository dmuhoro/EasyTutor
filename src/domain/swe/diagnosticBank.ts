import type { EvidenceDimension } from '../learning/types';

export interface SweDiagnosticItem {
  id: string;
  version: 1;
  skillId: string;
  prompt: string;
  answer: string;
  difficulty: 1 | 2 | 3;
  dimension: EvidenceDimension;
  provenance: 'internally_authored';
  validation: 'provisional';
}

/** Provisional, internally authored probes — not a certified curriculum bank. */
export const SWE_DIAGNOSTIC_BANK: SweDiagnosticItem[] = [
  { id: 'swe-prog-1', version: 1, skillId: 'programming_basics', prompt: 'Which JavaScript keyword declares a reassignable variable: let or const?', answer: 'let', difficulty: 1, dimension: 'recall', provenance: 'internally_authored', validation: 'provisional' },
  { id: 'swe-flow-1', version: 1, skillId: 'control_flow_functions', prompt: 'How many times does `for (let i = 0; i < 3; i++)` run its body?', answer: '3', difficulty: 1, dimension: 'application', provenance: 'internally_authored', validation: 'provisional' },
  { id: 'swe-ds-1', version: 1, skillId: 'data_structures', prompt: 'Which data structure is FIFO: stack or queue?', answer: 'queue', difficulty: 1, dimension: 'recall', provenance: 'internally_authored', validation: 'provisional' },
  { id: 'swe-algo-1', version: 1, skillId: 'algorithms', prompt: 'What is the Big-O of binary search on a sorted array of n items?', answer: 'O(log n)', difficulty: 2, dimension: 'application', provenance: 'internally_authored', validation: 'provisional' },
  { id: 'swe-sql-1', version: 1, skillId: 'relational_sql', prompt: 'Which SQL keyword retrieves rows: SELECT or STORE?', answer: 'SELECT', difficulty: 1, dimension: 'recall', provenance: 'internally_authored', validation: 'provisional' },
  { id: 'swe-api-1', version: 1, skillId: 'rest_apis', prompt: 'Which HTTP method retrieves a resource: GET or POST?', answer: 'GET', difficulty: 1, dimension: 'recall', provenance: 'internally_authored', validation: 'provisional' },
  { id: 'swe-test-1', version: 1, skillId: 'testing_review', prompt: 'What does a unit test verify: a single unit or the whole system?', answer: 'a single unit', difficulty: 2, dimension: 'application', provenance: 'internally_authored', validation: 'provisional' },
  { id: 'swe-git-1', version: 1, skillId: 'git_workflows', prompt: 'Which git command creates a local copy of a remote repository?', answer: 'git clone', difficulty: 1, dimension: 'recall', provenance: 'internally_authored', validation: 'provisional' },
];

export interface SweDiagnosticResponse {
  itemId: string;
  answer: string;
  hints: number;
  independent: boolean;
}

export function scoreSweDiagnostic(
  items: readonly SweDiagnosticItem[],
  responses: readonly SweDiagnosticResponse[],
): { strengths: string[]; gaps: string[]; untested: string[] } {
  const bySkill: Record<string, { correct: number; total: number; untested: boolean }> = {};
  for (const item of items) bySkill[item.skillId] ??= { correct: 0, total: 0, untested: true };
  for (const response of responses) {
    const item = items.find((candidate) => candidate.id === response.itemId);
    if (!item) continue;
    const skill = bySkill[item.skillId];
    skill.total += 1;
    skill.untested = false;
    if (response.answer.trim().toLowerCase() === item.answer.trim().toLowerCase() && response.independent) {
      skill.correct += 1;
    }
  }
  const strengths: string[] = [];
  const gaps: string[] = [];
  const untested: string[] = [];
  for (const [skill, value] of Object.entries(bySkill)) {
    if (value.untested) { untested.push(skill); continue; }
    if (value.total > 0 && value.correct / value.total >= 0.7) strengths.push(skill); else gaps.push(skill);
  }
  return { strengths, gaps, untested };
}
