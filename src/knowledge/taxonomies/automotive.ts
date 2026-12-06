/**
 * AUTOMOTIVE ENGINEERING CURRICULUM STRUCTURE (Sprint 106)
 *
 * Structure only: unit titles and module (topic) titles derived from the
 * learner's private curriculum index. No textbook prose, scans or copyrighted
 * text is stored here — only factual index terms.
 *
 * This module is the single source for both registries:
 *   - `curriculum.ts` → CANONICAL_CURRICULUM.UNIVERSITY.schools (what the UI renders)
 *   - `taxonomies/index.ts` → TAXONOMIES.university.schools (what the validator sees)
 *
 * `source_status` is DRAFT until a named human reviews the taxonomy. The UI
 * surfaces that status; it is never presented as an official award.
 */

import { stableHashId } from '../../../lib/stableId';

export type AutomotiveSourceStatus = 'DRAFT';

export const AUTOMOTIVE_SOURCE_STATUS: AutomotiveSourceStatus = 'DRAFT';
export const AUTOMOTIVE_SCHOOL_ID = 'UNI-AUTO';
export const AUTOMOTIVE_SCHOOL_TITLE = 'School of Automotive Engineering';

export interface AutomotiveUnit {
  /** Canonical subject id. Also the `subjects.id` value seeded in the DB. */
  id: string;
  /** Unit title shown to the learner. */
  title: string;
  /** `true` for the basic (support) units. */
  basic: boolean;
  /**
   * Module titles within the unit. These become `topics.title` rows and the
   * learner-facing topic picker. Derived from folder filenames, normalised.
   */
  modules: readonly string[];
}

/**
 * Deterministic UUID for a module/topic row.
 *
 * The same algorithm generates the ids embedded in the seed migration
 * (`supabase/migrations/20261206_automotive_curriculum_seed.sql`), so the app
 * can carry a real `topicId` offline without a DB round-trip and the write
 * still satisfies the canonical `topics` foreign key. The lockstep test fails
 * if the two ever drift.
 */
export const automotiveTopicId = (subjectId: string, moduleTitle: string): string =>
  stableHashId(`${subjectId}|${moduleTitle}`);

export interface AutomotiveTopic {
  id: string;
  title: string;
  subject_id: string;
  sort_order: number;
}

/** Resolved topic rows for a unit. Empty when the subject is not automotive. */
export const automotiveTopics = (subjectId: string | null | undefined): readonly AutomotiveTopic[] => {
  const unit = subjectId ? AUTOMOTIVE_UNITS.find((entry) => entry.id === subjectId) : undefined;
  if (!unit) return [];
  return unit.modules.map((title, index) => ({
    id: automotiveTopicId(unit.id, title),
    title,
    subject_id: unit.id,
    sort_order: index + 1,
  }));
};

export interface AutomotiveCourseNode {
  id: string;
  title: string;
}

export interface AutomotiveProgramNode {
  id: string;
  title: string;
  courses: readonly AutomotiveCourseNode[];
}

export interface AutomotiveDepartmentNode {
  id: string;
  title: string;
  programs: readonly AutomotiveProgramNode[];
}

export interface AutomotiveSchoolNode {
  id: string;
  title: string;
  departments: readonly AutomotiveDepartmentNode[];
}

export const AUTOMOTIVE_UNITS: readonly AutomotiveUnit[] = [
  // ── Basic units ─────────────────────────────────────────────────────────
  {
    id: 'UNI-AUTO-COMMUNICATION-SKILLS',
    title: 'Communication Skills',
    basic: true,
    modules: ['Oral Communication', 'Written Communication', 'Communication Skills Assessment'],
  },
  {
    id: 'UNI-AUTO-DIGITAL-LITERACY',
    title: 'Digital Literacy',
    basic: true,
    modules: ['Digital Literacy Fundamentals', 'Digital Literacy Assessment'],
  },
  {
    id: 'UNI-AUTO-ENTREPRENEURSHIP-SKILLS',
    title: 'Entrepreneurship Skills',
    basic: true,
    modules: ['Entrepreneurial Skills', 'Business Planning', 'Entrepreneurship Assessment'],
  },
  {
    id: 'UNI-AUTO-WORK-ETHICS-AND-PRACTICES',
    title: 'Work Ethics and Practices',
    basic: true,
    modules: ['Workplace Ethics', 'Professional Practice', 'Work Ethics Assessment'],
  },

  // ── Core units ──────────────────────────────────────────────────────────
  {
    id: 'UNI-AUTO-AUTOMOTIVE-ENGINEERING-SCIENCE',
    title: 'Automotive Engineering Science Principles',
    basic: false,
    modules: [
      'Mechanical Engineering Principles',
      'Motor Vehicle Engineering Science',
      'Applied Automotive Science',
    ],
  },
  {
    id: 'UNI-AUTO-ENGINE',
    title: 'Engine',
    basic: false,
    modules: ['Engine Components', 'Cooling Systems', 'Engine Service and Repair'],
  },
  {
    id: 'UNI-AUTO-ENGINEERING-DRAWING',
    title: 'Engineering Drawing',
    basic: false,
    modules: ['Engineering Drawing Fundamentals', 'Parts and Assembly Drawing', 'Assembly Practice'],
  },
  {
    id: 'UNI-AUTO-ENGINEERING-MATHEMATICS',
    title: 'Engineering Mathematics',
    basic: false,
    modules: [
      'Engineering Mathematics Fundamentals',
      'Applied Engineering Mathematics',
      'Engineering Mathematics Assessment',
    ],
  },
  {
    id: 'UNI-AUTO-VEHICLE-BASIC-MAINTENANCE',
    title: 'Vehicle Basic Maintenance',
    basic: false,
    modules: [
      'Vehicle Maintenance Fundamentals',
      'Automotive Maintenance Practice',
      'Maintenance Assessment',
    ],
  },
  {
    id: 'UNI-AUTO-VEHICLE-BRAKING-SYSTEM',
    title: 'Vehicle Braking System',
    basic: false,
    modules: [
      'Braking System Fundamentals',
      'Drum Brakes',
      'ABS and Brake Boosters',
      'Brake Troubleshooting',
    ],
  },
  {
    id: 'UNI-AUTO-VEHICLE-ELECTRICAL-SYSTEMS',
    title: 'Vehicle Electrical Systems',
    basic: false,
    modules: [
      'Electrical Systems Maintenance',
      'Automotive Electrical Circuits',
      'Electrical Systems Assessment',
    ],
  },
  {
    id: 'UNI-AUTO-VEHICLE-FUEL-SYSTEM',
    title: 'Vehicle Fuel System',
    basic: false,
    modules: ['Fuel System Fundamentals', 'Fuel System Service'],
  },
  {
    id: 'UNI-AUTO-VEHICLE-STEERING-SYSTEMS',
    title: 'Vehicle Steering Systems',
    basic: false,
    modules: ['Steering System Fundamentals', 'Steering System Service'],
  },
  {
    id: 'UNI-AUTO-VEHICLE-SUSPENSION-SYSTEM',
    title: 'Vehicle Suspension System',
    basic: false,
    modules: ['Suspension System Fundamentals', 'MacPherson Strut', 'Suspension Service'],
  },
  {
    id: 'UNI-AUTO-VEHICLE-TRANSMISSION-SYSTEMS',
    title: 'Vehicle Transmission Systems',
    basic: false,
    modules: [
      'Manual Gearbox',
      'Propeller Shaft Alignment',
      'Transmission Service',
      'Transmission Systems Assessment',
    ],
  },
  {
    id: 'UNI-AUTO-WORKSHOP-TECHNOLOGY',
    title: 'Workshop Technology',
    basic: false,
    modules: ['Manufacturing Processes', 'Workshop Practice', 'Workshop Technology Assessment'],
  },
];

const toProgramNode = (unit: AutomotiveUnit): AutomotiveProgramNode => ({
  id: `${unit.id}-PROG`,
  title: unit.title,
  courses: [{ id: unit.id, title: unit.title }],
});

/**
 * Build the University-portal school node from the flat unit list.
 * Departments group the real corpus: Core Units and Basic Units.
 */
export const AUTOMOTIVE_DEPARTMENTS: readonly AutomotiveDepartmentNode[] = [
  {
    id: 'UNI-AUTO-CORE',
    title: 'Core Units',
    programs: AUTOMOTIVE_UNITS.filter((unit) => !unit.basic).map(toProgramNode),
  },
  {
    id: 'UNI-AUTO-BASIC',
    title: 'Basic Units',
    programs: AUTOMOTIVE_UNITS.filter((unit) => unit.basic).map(toProgramNode),
  },
];

export const AUTOMOTIVE_SCHOOL: AutomotiveSchoolNode = {
  id: AUTOMOTIVE_SCHOOL_ID,
  title: AUTOMOTIVE_SCHOOL_TITLE,
  departments: AUTOMOTIVE_DEPARTMENTS,
};

/** Look up the unit that backs a course/subject id. */
export const automotiveUnitFor = (subjectId: string | null | undefined): AutomotiveUnit | undefined =>
  subjectId ? AUTOMOTIVE_UNITS.find((unit) => unit.id === subjectId) : undefined;

/** Module titles for a course/subject id. Empty when the id is not automotive. */
export const automotiveModulesFor = (subjectId: string | null | undefined): readonly string[] =>
  automotiveUnitFor(subjectId)?.modules ?? [];
