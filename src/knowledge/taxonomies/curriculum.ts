/**
 * CANONICAL CURRICULUM REGISTRY
 * 
 * The authoritative spine for High School, University, and Knowledge Explorer hierarchies.
 */
import { AUTOMOTIVE_SCHOOL } from './automotive';
import { SWE_SCHOOL } from './swe';
import { IMT_SCHOOL, IND_DOMAIN } from './mechatronics';

export const CANONICAL_CURRICULUM = {
  HIGH_SCHOOL: {
    subjects: [
      {
        id: 'HS-MATH',
        title: 'Mathematics',
        topics: [
          {
            id: 'HS-MATH-ALG',
            title: 'Algebra',
            subtopics: ['Linear Equations', 'Quadratic Expressions', 'Polynomials']
          },
          {
            id: 'HS-MATH-CALC',
            title: 'Calculus',
            subtopics: ['Limits', 'Differentiation', 'Integration']
          }
        ]
      }
    ]
  },
  
  UNIVERSITY: {
    schools: [
      {
        id: 'UNI-SCHOOL-COMP',
        title: 'School of Computing',
        departments: [
          {
            id: 'UNI-DEPT-AI',
            title: 'Artificial Intelligence',
            programs: [
              {
                id: 'UNI-PROG-CS',
                title: 'Computer Science',
                courses: [
                  { id: 'UNI-COURSE-DSA', title: 'Data Structures & Algorithms' }
                ]
              }
            ]
          }
        ]
      },
      // Sprint 106: the learner's Automotive Engineering corpus, modelled as a
      // school in the existing University portal. Structure only (see
      // `automotive.ts`); no copyrighted text lives here.
      AUTOMOTIVE_SCHOOL,
      // Sprint 113: the learner's Software Engineering corpus, modelled as a
      // school in the existing University portal. Structure only (see
      // `swe.ts`); no copyrighted text lives here.
      SWE_SCHOOL,
      // Sprint A (mechatronics track): diploma + degree units as a school in
      // the University portal. Structure only (see `mechatronics.ts`).
      IMT_SCHOOL
    ]
  },

  KNOWLEDGE_EXPLORER: {
    domains: [
      {
        id: 'KE-DOMAIN-AI',
        title: 'Artificial Intelligence',
        paths: [
          { id: 'KE-PATH-ML', title: 'Machine Learning Masterclass' }
        ]
      },
      // Sprint A (mechatronics track): postgrad units as a domain.
      // Structure only (see `mechatronics.ts`).
      IND_DOMAIN
    ]
  }
};
