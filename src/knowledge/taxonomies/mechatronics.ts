/**
 * MECHATRONICS CURRICULUM STRUCTURE (Sprint A, mechatronics track)
 *
 * Structure only: unit titles and module (topic) titles are factual index
 * terms. No textbook prose, scans or copyrighted text is stored here — only
 * factual index terms, the same rights guardrail as `automotive.ts` and
 * `swe.ts`.
 *
 * Coverage: 11 `UNI-IMT-*` units (7 diploma, TVET level 6 `071606T4IMT`;
 * 4 degree) and 4 `KE-IND-*` postgrad units. Each unit carries its `tier`
 * (`diploma` | `degree` | `postgrad`, threaded to the library Tier selector
 * in Sprint D) and its industrial `domainNode` (the shared `DomainNodeId`
 * from `src/domain/industrialist/graph.ts` — referenced, never copied).
 *
 * This module is the single source for both registries:
 *   - `curriculum.ts` → CANONICAL_CURRICULUM.UNIVERSITY.schools (IMT school)
 *     and KNOWLEDGE_EXPLORER.domains (KE-IND domain)
 *   - `taxonomies/index.ts` → TAXONOMIES.university.schools and
 *     TAXONOMIES.knowledge_explorer (same nodes)
 *
 * `source_status` is DRAFT until a named human reviews the taxonomy. The UI
 * surfaces that status; it is never presented as an official award.
 */

import { stableHashId } from '../../../lib/stableId';
import type { DomainNodeId } from '../../domain/industrialist/graph';

export type MechatronicsSourceStatus = 'DRAFT';

export const MECHATRONICS_SOURCE_STATUS: MechatronicsSourceStatus = 'DRAFT';

export type MechatronicsTier = 'diploma' | 'degree' | 'postgrad';

export const MECHATRONICS_TIERS: readonly MechatronicsTier[] = ['diploma', 'degree', 'postgrad'];

/**
 * Runtime membership guard. Tier keys arrive from UI state and JSON import
 * plans, so every threading point validates through this guard and fails
 * closed on anything outside the union.
 */
export const isMechatronicsTier = (value: unknown): value is MechatronicsTier =>
  typeof value === 'string' && (MECHATRONICS_TIERS as readonly string[]).includes(value);

export const IMT_SCHOOL_ID = 'UNI-IMT';
export const IMT_SCHOOL_TITLE = 'School of Mechatronics';
export const IND_DOMAIN_ID = 'KE-IND';
export const IND_DOMAIN_TITLE = 'Industrial Mechatronics';

export interface MechatronicsUnit {
  /** Canonical subject id. Also the `subjects.id` value a future seed uses. */
  id: string;
  /** Unit title shown to the learner. Factual index term only. */
  title: string;
  /** Award tier; Sprint D threads this to the library Tier selector. */
  tier: MechatronicsTier;
  /**
   * Industrial domain node for the unit. Always a shared `DomainNodeId`;
   * Sprint D threads this to the library Domain Node selector.
   */
  domainNode: DomainNodeId;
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
 * Same algorithm as `sweTopicId` (`stableHashId` over
 * `${subjectId}|${moduleTitle}`), so a future seed migration can embed these
 * ids and the app can carry a real `topicId` offline without a DB round-trip.
 * Sprint A writes no migration; the lockstep test pins the derivation so the
 * seed cannot drift when it lands.
 */
export const mechatronicsTopicId = (subjectId: string, moduleTitle: string): string =>
  stableHashId(`${subjectId}|${moduleTitle}`);

export interface MechatronicsTopic {
  id: string;
  title: string;
  subject_id: string;
  sort_order: number;
}

/** Resolved topic rows for a unit. Empty when the subject is not mechatronics. */
export const mechatronicsTopics = (
  subjectId: string | null | undefined,
): readonly MechatronicsTopic[] => {
  const unit = subjectId ? MECHATRONICS_UNITS.find((entry) => entry.id === subjectId) : undefined;
  if (!unit) return [];
  return unit.modules.map((title, index) => ({
    id: mechatronicsTopicId(unit.id, title),
    title,
    subject_id: unit.id,
    sort_order: index + 1,
  }));
};

export interface MechatronicsCourseNode {
  id: string;
  title: string;
}

export interface MechatronicsProgramNode {
  id: string;
  title: string;
  courses: readonly MechatronicsCourseNode[];
}

export interface MechatronicsDepartmentNode {
  id: string;
  title: string;
  programs: readonly MechatronicsProgramNode[];
}

export interface MechatronicsSchoolNode {
  id: string;
  title: string;
  departments: readonly MechatronicsDepartmentNode[];
}

export interface MechatronicsPathNode {
  id: string;
  title: string;
}

export interface MechatronicsDomainNode {
  id: string;
  title: string;
  paths: readonly MechatronicsPathNode[];
}

export const MECHATRONICS_UNITS: readonly MechatronicsUnit[] = [
  // ── Diploma units (TVET level 6, 071606T4IMT) ───────────────────────────
  {
    id: 'UNI-IMT-DIP-FOUNDATIONS',
    title: 'Mechatronics Foundations',
    tier: 'diploma',
    domainNode: 'cyber_physical',
    modules: [
      'Introduction to Mechatronics',
      'Measurement and Units',
      'Engineering Sketching Basics',
    ],
  },
  {
    id: 'UNI-IMT-DIP-ELECTRICAL',
    title: 'Electrical Systems',
    tier: 'diploma',
    domainNode: 'machine_cell',
    modules: ['DC Circuits', 'AC Circuits', 'Electrical Installation Practice'],
  },
  {
    id: 'UNI-IMT-DIP-ELECTRONICS',
    title: 'Electronics and Sensors',
    tier: 'diploma',
    domainNode: 'machine_cell',
    modules: ['Semiconductor Devices', 'Sensor Types and Signals', 'Measurement Instruments'],
  },
  {
    id: 'UNI-IMT-DIP-MECHANICAL',
    title: 'Mechanical Fitting and Assembly',
    tier: 'diploma',
    domainNode: 'machine_cell',
    modules: ['Hand Tools and Fitting', 'Fasteners and Assembly', 'Bearings and Transmissions'],
  },
  {
    id: 'UNI-IMT-DIP-PLC',
    title: 'PLC Control Systems',
    tier: 'diploma',
    domainNode: 'factory_ops',
    modules: ['PLC Hardware Basics', 'Ladder Logic Fundamentals', 'Timers Counters and Sequencing'],
  },
  {
    id: 'UNI-IMT-DIP-MAINTENANCE',
    title: 'Plant Maintenance Practice',
    tier: 'diploma',
    domainNode: 'factory_ops',
    modules: ['Preventive Maintenance', 'Fault Diagnosis Practice', 'Maintenance Documentation'],
  },
  {
    id: 'UNI-IMT-DIP-WORKSHOP',
    title: 'Workshop Technology and Safety',
    tier: 'diploma',
    domainNode: 'factory_ops',
    modules: ['Workshop Safety Practice', 'Machining Basics', 'Welding Basics'],
  },

  // ── Degree units ─────────────────────────────────────────────────────────
  {
    id: 'UNI-IMT-DEG-CONTROL',
    title: 'Control Engineering',
    tier: 'degree',
    domainNode: 'cyber_physical',
    modules: ['Feedback Control Theory', 'Transfer Functions and Stability', 'PID Controller Tuning'],
  },
  {
    id: 'UNI-IMT-DEG-ROBOTICS',
    title: 'Robotics',
    tier: 'degree',
    domainNode: 'machine_cell',
    modules: ['Robot Kinematics Basics', 'Robot Programming Practice', 'End Effectors and Grippers'],
  },
  {
    id: 'UNI-IMT-DEG-EMBEDDED',
    title: 'Embedded Systems',
    tier: 'degree',
    domainNode: 'cyber_physical',
    modules: [
      'Microcontroller Architecture',
      'C Programming for Microcontrollers',
      'Interfacing and Peripherals',
    ],
  },
  {
    id: 'UNI-IMT-DEG-AUTOMATION',
    title: 'Industrial Automation',
    tier: 'degree',
    domainNode: 'factory_ops',
    modules: ['SCADA Supervision Basics', 'Industrial Networks', 'Automated Cell Design'],
  },

  // ── Postgrad units (knowledge explorer) ──────────────────────────────────
  {
    id: 'KE-IND-SMART-MFG',
    title: 'Smart Manufacturing',
    tier: 'postgrad',
    domainNode: 'factory_ops',
    modules: [
      'Digital Twin Concepts',
      'Manufacturing Execution Systems',
      'Predictive Maintenance Analytics',
    ],
  },
  {
    id: 'KE-IND-IIOT',
    title: 'Industrial IoT Systems',
    tier: 'postgrad',
    domainNode: 'cyber_physical',
    modules: ['IoT Sensor Networks', 'Edge Computing Basics', 'Industrial Data Protocols'],
  },
  {
    id: 'KE-IND-ADV-ROBOTICS',
    title: 'Advanced Robotics',
    tier: 'postgrad',
    domainNode: 'machine_cell',
    modules: ['Mobile Robot Navigation', 'Robot Vision Basics', 'Collaborative Robot Safety'],
  },
  {
    id: 'KE-IND-ENTERPRISE',
    title: 'Enterprise Systems Integration',
    tier: 'postgrad',
    domainNode: 'enterprise_capital',
    modules: ['ERP and Plant Integration', 'Production Planning Basics', 'Lifecycle Cost Analysis'],
  },
];

const toProgramNode = (unit: MechatronicsUnit): MechatronicsProgramNode => ({
  id: `${unit.id}-PROG`,
  title: unit.title,
  courses: [{ id: unit.id, title: unit.title }],
});

/**
 * Build the University-portal school node from the diploma + degree units.
 * Departments group the real corpus by award tier.
 */
export const IMT_DEPARTMENTS: readonly MechatronicsDepartmentNode[] = [
  {
    id: 'UNI-IMT-DIPLOMA',
    title: 'Diploma (TVET)',
    programs: MECHATRONICS_UNITS.filter((unit) => unit.tier === 'diploma').map(toProgramNode),
  },
  {
    id: 'UNI-IMT-DEGREE',
    title: 'Degree',
    programs: MECHATRONICS_UNITS.filter((unit) => unit.tier === 'degree').map(toProgramNode),
  },
];

export const IMT_SCHOOL: MechatronicsSchoolNode = {
  id: IMT_SCHOOL_ID,
  title: IMT_SCHOOL_TITLE,
  departments: IMT_DEPARTMENTS,
};

/** Postgrad units as the knowledge-explorer domain node. */
export const IND_DOMAIN: MechatronicsDomainNode = {
  id: IND_DOMAIN_ID,
  title: IND_DOMAIN_TITLE,
  paths: MECHATRONICS_UNITS.filter((unit) => unit.tier === 'postgrad').map((unit) => ({
    id: unit.id,
    title: unit.title,
  })),
};

/** Look up the unit that backs a course/subject id. */
export const mechatronicsUnitFor = (
  subjectId: string | null | undefined,
): MechatronicsUnit | undefined =>
  subjectId ? MECHATRONICS_UNITS.find((unit) => unit.id === subjectId) : undefined;

/**
 * Look up a unit by its learner-facing title (Sprint F). Explore cards and
 * free-form goal topics carry titles, not ids; an exact title match resolves
 * the unit so its tier/domain tags can ride along in `learning_goals.data`.
 * Returns undefined for anything else — never a guess.
 */
export const mechatronicsUnitForTitle = (
  title: string | null | undefined,
): MechatronicsUnit | undefined =>
  title ? MECHATRONICS_UNITS.find((unit) => unit.title === title) : undefined;

/** Module titles for a course/subject id. Empty when the id is not mechatronics. */
export const mechatronicsModulesFor = (
  subjectId: string | null | undefined,
): readonly string[] => mechatronicsUnitFor(subjectId)?.modules ?? [];
