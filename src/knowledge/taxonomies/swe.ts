/**
 * SOFTWARE ENGINEERING CURRICULUM STRUCTURE (Sprint 113, B2)
 *
 * Structure only: unit titles and module (topic) titles are factual index
 * terms. No textbook prose, scans or copyrighted text is stored here — only
 * factual index terms, the same rights guardrail as `automotive.ts`.
 *
 * This module is the single source for both registries:
 *   - `curriculum.ts` → CANONICAL_CURRICULUM.UNIVERSITY.schools (what the UI renders)
 *   - `taxonomies/index.ts` → TAXONOMIES.university.schools (what the validator sees)
 *
 * `source_status` is DRAFT until a named human reviews the taxonomy. The UI
 * surfaces that status; it is never presented as an official award.
 */

import { stableHashId } from '../../../lib/stableId';

export type SweSourceStatus = 'DRAFT';

export const SWE_SOURCE_STATUS: SweSourceStatus = 'DRAFT';
export const SWE_SCHOOL_ID = 'UNI-SWE';
export const SWE_SCHOOL_TITLE = 'School of Software Engineering';

export interface SweUnit {
  /** Canonical subject id. Also the `subjects.id` value seeded in the DB. */
  id: string;
  /** Unit title shown to the learner. */
  title: string;
  /** `true` for the foundation units. */
  basic: boolean;
  /**
   * Module titles within the unit. These become `topics.title` rows and the
   * learner-facing topic picker. Structure-only index terms, normalised;
   * non-empty and unique per unit.
   */
  modules: readonly string[];
}

/**
 * Deterministic UUID for a module/topic row.
 *
 * The same algorithm generates the ids embedded in the seed migration
 * (`supabase/migrations/20261208_swe_curriculum_seed.sql`), so the app
 * can carry a real `topicId` offline without a DB round-trip and the write
 * still satisfies the canonical `topics` foreign key. The lockstep test fails
 * if the two ever drift.
 */
export const sweTopicId = (subjectId: string, moduleTitle: string): string =>
  stableHashId(`${subjectId}|${moduleTitle}`);

export interface SweTopic {
  id: string;
  title: string;
  subject_id: string;
  sort_order: number;
}

/** Resolved topic rows for a unit. Empty when the subject is not SWE. */
export const sweTopics = (subjectId: string | null | undefined): readonly SweTopic[] => {
  const unit = subjectId ? SWE_UNITS.find((entry) => entry.id === subjectId) : undefined;
  if (!unit) return [];
  return unit.modules.map((title, index) => ({
    id: sweTopicId(unit.id, title),
    title,
    subject_id: unit.id,
    sort_order: index + 1,
  }));
};

export interface SweCourseNode {
  id: string;
  title: string;
}

export interface SweProgramNode {
  id: string;
  title: string;
  courses: readonly SweCourseNode[];
}

export interface SweDepartmentNode {
  id: string;
  title: string;
  programs: readonly SweProgramNode[];
}

export interface SweSchoolNode {
  id: string;
  title: string;
  departments: readonly SweDepartmentNode[];
}

export const SWE_UNITS: readonly SweUnit[] = [
  // ── Foundation units ──────────────────────────────────────────────────
  {
    id: 'UNI-SWE-PROGRAMMING',
    title: 'Programming Foundations',
    basic: true,
    modules: [
      'Programming Fundamentals',
      'Control Flow and Functions',
      'Object-Oriented Programming',
    ],
  },
  {
    id: 'UNI-SWE-DSA',
    title: 'Data Structures and Algorithms',
    basic: true,
    modules: ['Algorithm Complexity Analysis', 'Linear Data Structures', 'Trees Graphs and Searching'],
  },
  {
    id: 'UNI-SWE-DATABASES',
    title: 'Databases',
    basic: true,
    modules: ['Relational Modelling and SQL', 'Indexing and Transactions', 'NoSQL Data Stores'],
  },

  // ── Core engineering units ─────────────────────────────────────────────
  {
    id: 'UNI-SWE-NETWORKS-DISTRIBUTED',
    title: 'Networks and Distributed Systems',
    basic: false,
    modules: [
      'Networking Fundamentals',
      'Distributed Systems Concepts',
      'System Design Practice',
    ],
  },
  {
    id: 'UNI-SWE-WEB',
    title: 'Web Development',
    basic: false,
    modules: ['HTML and CSS Foundations', 'JavaScript and Frontend Frameworks', 'Backend Web Development'],
  },
  {
    id: 'UNI-SWE-API-WEB3',
    title: 'APIs and Web3',
    basic: false,
    modules: ['REST and GraphQL APIs', 'Authentication and API Security', 'Web3 and Smart Contract Basics'],
  },
  {
    id: 'UNI-SWE-CLOUD-GIT',
    title: 'Cloud and Git Workflows',
    basic: false,
    modules: ['Git and Version Control Workflows', 'Cloud Deployment Fundamentals', 'CI CD Pipelines'],
  },
  {
    id: 'UNI-SWE-SECURITY',
    title: 'Security',
    basic: false,
    modules: [
      'Application Security Fundamentals',
      'Cryptography and Secrets Management',
      'Security Assessment',
    ],
  },

  // ── Applied practice units ─────────────────────────────────────────────
  {
    id: 'UNI-SWE-SE-PRACTICE',
    title: 'Software Engineering Practice',
    basic: false,
    modules: ['Software Development Lifecycle', 'Testing and Code Review', 'Agile Delivery Practice'],
  },
  {
    id: 'UNI-SWE-AI-ML-LLM',
    title: 'AI, Machine Learning and LLM Systems',
    basic: false,
    modules: ['Machine Learning Fundamentals', 'Neural Networks and Deep Learning', 'LLM Systems Overview'],
  },
  {
    id: 'UNI-SWE-PROMPT-RAG',
    title: 'Prompt Engineering and RAG',
    basic: false,
    modules: ['Prompt Engineering Fundamentals', 'Retrieval Augmented Generation', 'AI Evaluation Practice'],
  },
  {
    id: 'UNI-SWE-PROJECTS-INTERVIEW',
    title: 'Projects and Interview Preparation',
    basic: false,
    modules: ['Portfolio Project Practice', 'Coding Interview Preparation', 'Interview Assessment'],
  },
];

const toProgramNode = (unit: SweUnit): SweProgramNode => ({
  id: `${unit.id}-PROG`,
  title: unit.title,
  courses: [{ id: unit.id, title: unit.title }],
});

/**
 * Build the University-portal school node from the flat unit list.
 * Departments group the real corpus: Foundations, Core Engineering,
 * and Applied Practice.
 */
export const SWE_DEPARTMENTS: readonly SweDepartmentNode[] = [
  {
    id: 'UNI-SWE-FOUNDATIONS',
    title: 'Foundations',
    programs: SWE_UNITS.filter((unit) => unit.basic).map(toProgramNode),
  },
  {
    id: 'UNI-SWE-CORE',
    title: 'Core Engineering',
    programs: SWE_UNITS.filter(
      (unit) =>
        !unit.basic &&
        ['UNI-SWE-NETWORKS-DISTRIBUTED', 'UNI-SWE-WEB', 'UNI-SWE-API-WEB3', 'UNI-SWE-CLOUD-GIT', 'UNI-SWE-SECURITY'].includes(
          unit.id,
        ),
    ).map(toProgramNode),
  },
  {
    id: 'UNI-SWE-APPLIED',
    title: 'Applied Practice',
    programs: SWE_UNITS.filter(
      (unit) =>
        !unit.basic &&
        ['UNI-SWE-SE-PRACTICE', 'UNI-SWE-AI-ML-LLM', 'UNI-SWE-PROMPT-RAG', 'UNI-SWE-PROJECTS-INTERVIEW'].includes(
          unit.id,
        ),
    ).map(toProgramNode),
  },
];

export const SWE_SCHOOL: SweSchoolNode = {
  id: SWE_SCHOOL_ID,
  title: SWE_SCHOOL_TITLE,
  departments: SWE_DEPARTMENTS,
};

/** Look up the unit that backs a course/subject id. */
export const sweUnitFor = (subjectId: string | null | undefined): SweUnit | undefined =>
  subjectId ? SWE_UNITS.find((unit) => unit.id === subjectId) : undefined;

/** Module titles for a course/subject id. Empty when the id is not SWE. */
export const sweModulesFor = (subjectId: string | null | undefined): readonly string[] =>
  sweUnitFor(subjectId)?.modules ?? [];
