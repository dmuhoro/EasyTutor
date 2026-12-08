// SWE skill graph (Sprint 114, B3). Pure structure: skill ids and prerequisite
// edges only — no prose, no copyrighted text. Mirrors the mathematics /
// physics `skillGraph` pattern and feeds the shared `runSubjectJourney`
// state machine (no new engine).
export const SWE_SKILLS = [
  'programming_basics',
  'control_flow_functions',
  'data_structures',
  'algorithms',
  'relational_sql',
  'rest_apis',
  'testing_review',
  'git_workflows',
] as const;
export type SweSkill = (typeof SWE_SKILLS)[number];
export const SWE_PREREQ_EDGES: { from: string; to: string }[] = [
  { from: 'programming_basics', to: 'control_flow_functions' },
  { from: 'control_flow_functions', to: 'data_structures' },
  { from: 'data_structures', to: 'algorithms' },
  { from: 'control_flow_functions', to: 'relational_sql' },
  { from: 'data_structures', to: 'rest_apis' },
  { from: 'control_flow_functions', to: 'testing_review' },
  { from: 'programming_basics', to: 'git_workflows' },
];
