/**
 * SINGLE SOURCE OF TRUTH — Subjects
 * IDs are stable kebab strings that ARE the subjects.id TEXT PK in the DB.
 * This is the ONLY place subjects are defined.
 */
export type SubjectLevel = 'high_school' | 'university' | 'self_directed';

export interface SubjectDef {
  id: string;
  name: string;
  level: SubjectLevel;
  icon: string;
  description: string;
  kicd_ref?: string;
}

export const SUBJECTS: SubjectDef[] = [
  // High School (KCSE)
  { id: 'hs-math',        name: 'Mathematics',                  level: 'high_school', icon: '🧮', description: 'KCSE Mathematics (Form 1–4)',              kicd_ref: 'KICD/MAT/001' },
  { id: 'hs-physics',     name: 'Physics',                      level: 'high_school', icon: '⚛️', description: 'KCSE Physics (Form 1–4)',                  kicd_ref: 'KICD/PHY/002' },
  { id: 'hs-chemistry',   name: 'Chemistry',                    level: 'high_school', icon: '🧪', description: 'KCSE Chemistry (Form 1–4)',                kicd_ref: 'KICD/CHE/003' },
  { id: 'hs-biology',     name: 'Biology',                      level: 'high_school', icon: '🧬', description: 'KCSE Biology (Form 1–4)',                  kicd_ref: 'KICD/BIO/004' },
  { id: 'hs-english',     name: 'English',                      level: 'high_school', icon: '📖', description: 'KCSE English (Form 1–4)',                  kicd_ref: 'KICD/ENG/005' },
  { id: 'hs-kiswahili',   name: 'Kiswahili',                    level: 'high_school', icon: '🇰🇪', description: 'KCSE Kiswahili (Form 1–4)',               kicd_ref: 'KICD/KIS/006' },
  { id: 'hs-history',     name: 'History & Government',         level: 'high_school', icon: '🏛️', description: 'KCSE History & Government (Form 1–4)',    kicd_ref: 'KICD/HIS/007' },
  { id: 'hs-geography',   name: 'Geography',                    level: 'high_school', icon: '🌍', description: 'KCSE Geography (Form 1–4)',                kicd_ref: 'KICD/GEO/008' },
  { id: 'hs-business',    name: 'Business Studies',             level: 'high_school', icon: '💼', description: 'KCSE Business Studies (Form 1–4)',         kicd_ref: 'KICD/BUS/009' },
  { id: 'hs-cre',         name: 'Christian Religious Education',level: 'high_school', icon: '✝️', description: 'KCSE CRE (Form 1–4)',                     kicd_ref: 'KICD/CRE/010' },
  { id: 'hs-technical',   name: 'Technical Drawing',            level: 'high_school', icon: '📐', description: 'KCSE Technical Drawing (Form 1–4)',        kicd_ref: 'KICD/TEC/011' },
  { id: 'hs-computer',    name: 'Computer Studies',             level: 'high_school', icon: '💻', description: 'KCSE Computer Studies (Form 1–4)',         kicd_ref: 'KICD/COM/012' },
  { id: 'hs-agriculture', name: 'Agriculture',                  level: 'high_school', icon: '🌾', description: 'KCSE Agriculture (Form 1–4)',              kicd_ref: 'KICD/AGR/013' },
  { id: 'hs-home-science',name: 'Home Science',                 level: 'high_school', icon: '🏠', description: 'KCSE Home Science (Form 1–4)',             kicd_ref: 'KICD/HOM/014' },
  // University
  { id: 'uni-engineering',      name: 'Engineering',              level: 'university', icon: '⚙️', description: 'Degree-level Engineering' },
  { id: 'uni-computer-science', name: 'Computer Science',         level: 'university', icon: '🖥️', description: 'Degree-level Computer Science' },
  { id: 'uni-medicine',         name: 'Medicine & Health Sciences',level: 'university', icon: '🩺', description: 'Degree-level Medicine' },
  { id: 'uni-law',              name: 'Law',                      level: 'university', icon: '⚖️', description: 'Degree-level Law' },
  { id: 'uni-business',         name: 'Business & Economics',     level: 'university', icon: '📊', description: 'Degree-level Business & Economics' },
  // Automotive Engineering school (Sprint 106 — School of Automotive Engineering).
  // Ids and names mirror src/knowledge/taxonomies/automotive.ts so a library
  // import tagged here carries the same taxonomy_scope the quiz grounding
  // retrieves on. Titles are factual index terms, never textbook prose.
  { id: 'UNI-AUTO-COMMUNICATION-SKILLS', name: 'Communication Skills', level: 'university', icon: '🗣️', description: 'Automotive unit (DRAFT): Communication Skills' },
  { id: 'UNI-AUTO-DIGITAL-LITERACY', name: 'Digital Literacy', level: 'university', icon: '💻', description: 'Automotive unit (DRAFT): Digital Literacy' },
  { id: 'UNI-AUTO-ENTREPRENEURSHIP-SKILLS', name: 'Entrepreneurship Skills', level: 'university', icon: '💡', description: 'Automotive unit (DRAFT): Entrepreneurship Skills' },
  { id: 'UNI-AUTO-WORK-ETHICS-AND-PRACTICES', name: 'Work Ethics and Practices', level: 'university', icon: '🤝', description: 'Automotive unit (DRAFT): Work Ethics and Practices' },
  { id: 'UNI-AUTO-AUTOMOTIVE-ENGINEERING-SCIENCE', name: 'Automotive Engineering Science Principles', level: 'university', icon: '⚙️', description: 'Automotive unit (DRAFT): Automotive Engineering Science Principles' },
  { id: 'UNI-AUTO-ENGINE', name: 'Engine', level: 'university', icon: '🔧', description: 'Automotive unit (DRAFT): Engine' },
  { id: 'UNI-AUTO-ENGINEERING-DRAWING', name: 'Engineering Drawing', level: 'university', icon: '📐', description: 'Automotive unit (DRAFT): Engineering Drawing' },
  { id: 'UNI-AUTO-ENGINEERING-MATHEMATICS', name: 'Engineering Mathematics', level: 'university', icon: '🧮', description: 'Automotive unit (DRAFT): Engineering Mathematics' },
  { id: 'UNI-AUTO-VEHICLE-BASIC-MAINTENANCE', name: 'Vehicle Basic Maintenance', level: 'university', icon: '🚗', description: 'Automotive unit (DRAFT): Vehicle Basic Maintenance' },
  { id: 'UNI-AUTO-VEHICLE-BRAKING-SYSTEM', name: 'Vehicle Braking System', level: 'university', icon: '🛑', description: 'Automotive unit (DRAFT): Vehicle Braking System' },
  { id: 'UNI-AUTO-VEHICLE-ELECTRICAL-SYSTEMS', name: 'Vehicle Electrical Systems', level: 'university', icon: '🔋', description: 'Automotive unit (DRAFT): Vehicle Electrical Systems' },
  { id: 'UNI-AUTO-VEHICLE-FUEL-SYSTEM', name: 'Vehicle Fuel System', level: 'university', icon: '⛽', description: 'Automotive unit (DRAFT): Vehicle Fuel System' },
  { id: 'UNI-AUTO-VEHICLE-STEERING-SYSTEMS', name: 'Vehicle Steering Systems', level: 'university', icon: '🎡', description: 'Automotive unit (DRAFT): Vehicle Steering Systems' },
  { id: 'UNI-AUTO-VEHICLE-SUSPENSION-SYSTEM', name: 'Vehicle Suspension System', level: 'university', icon: '🔩', description: 'Automotive unit (DRAFT): Vehicle Suspension System' },
  { id: 'UNI-AUTO-VEHICLE-TRANSMISSION-SYSTEMS', name: 'Vehicle Transmission Systems', level: 'university', icon: '⚙️', description: 'Automotive unit (DRAFT): Vehicle Transmission Systems' },
  { id: 'UNI-AUTO-WORKSHOP-TECHNOLOGY', name: 'Workshop Technology', level: 'university', icon: '🏭', description: 'Automotive unit (DRAFT): Workshop Technology' },
  // Software Engineering school (Sprint 113 — School of Software Engineering).
  // Ids and names mirror src/knowledge/taxonomies/swe.ts so a library
  // import tagged here carries the same taxonomy_scope the quiz grounding
  // retrieves on. Titles are factual index terms, never textbook prose.
  { id: 'UNI-SWE-PROGRAMMING', name: 'Programming Foundations', level: 'university', icon: '💻', description: 'SWE unit (DRAFT): Programming Foundations' },
  { id: 'UNI-SWE-DSA', name: 'Data Structures and Algorithms', level: 'university', icon: '🧮', description: 'SWE unit (DRAFT): Data Structures and Algorithms' },
  { id: 'UNI-SWE-DATABASES', name: 'Databases', level: 'university', icon: '🗄️', description: 'SWE unit (DRAFT): Databases' },
  { id: 'UNI-SWE-NETWORKS-DISTRIBUTED', name: 'Networks and Distributed Systems', level: 'university', icon: '🌐', description: 'SWE unit (DRAFT): Networks and Distributed Systems' },
  { id: 'UNI-SWE-WEB', name: 'Web Development', level: 'university', icon: '🌍', description: 'SWE unit (DRAFT): Web Development' },
  { id: 'UNI-SWE-API-WEB3', name: 'APIs and Web3', level: 'university', icon: '🔌', description: 'SWE unit (DRAFT): APIs and Web3' },
  { id: 'UNI-SWE-SE-PRACTICE', name: 'Software Engineering Practice', level: 'university', icon: '⚙️', description: 'SWE unit (DRAFT): Software Engineering Practice' },
  { id: 'UNI-SWE-AI-ML-LLM', name: 'AI, Machine Learning and LLM Systems', level: 'university', icon: '🤖', description: 'SWE unit (DRAFT): AI, Machine Learning and LLM Systems' },
  { id: 'UNI-SWE-PROMPT-RAG', name: 'Prompt Engineering and RAG', level: 'university', icon: '💬', description: 'SWE unit (DRAFT): Prompt Engineering and RAG' },
  { id: 'UNI-SWE-CLOUD-GIT', name: 'Cloud and Git Workflows', level: 'university', icon: '☁️', description: 'SWE unit (DRAFT): Cloud and Git Workflows' },
  { id: 'UNI-SWE-SECURITY', name: 'Security', level: 'university', icon: '🔒', description: 'SWE unit (DRAFT): Security' },
  { id: 'UNI-SWE-PROJECTS-INTERVIEW', name: 'Projects and Interview Preparation', level: 'university', icon: '🎯', description: 'SWE unit (DRAFT): Projects and Interview Preparation' },
  // Mechatronics track, Sprint A — School of Mechatronics (diploma + degree).
  // Ids and names mirror src/knowledge/taxonomies/mechatronics.ts. Titles are
  // factual index terms, never textbook prose.
  { id: 'UNI-IMT-DIP-FOUNDATIONS', name: 'Mechatronics Foundations', level: 'university', icon: '🤖', description: 'IMT diploma unit (DRAFT): Mechatronics Foundations' },
  { id: 'UNI-IMT-DIP-ELECTRICAL', name: 'Electrical Systems', level: 'university', icon: '⚡', description: 'IMT diploma unit (DRAFT): Electrical Systems' },
  { id: 'UNI-IMT-DIP-ELECTRONICS', name: 'Electronics and Sensors', level: 'university', icon: '📟', description: 'IMT diploma unit (DRAFT): Electronics and Sensors' },
  { id: 'UNI-IMT-DIP-MECHANICAL', name: 'Mechanical Fitting and Assembly', level: 'university', icon: '🔧', description: 'IMT diploma unit (DRAFT): Mechanical Fitting and Assembly' },
  { id: 'UNI-IMT-DIP-PLC', name: 'PLC Control Systems', level: 'university', icon: '🕹️', description: 'IMT diploma unit (DRAFT): PLC Control Systems' },
  { id: 'UNI-IMT-DIP-MAINTENANCE', name: 'Plant Maintenance Practice', level: 'university', icon: '🛠️', description: 'IMT diploma unit (DRAFT): Plant Maintenance Practice' },
  { id: 'UNI-IMT-DIP-WORKSHOP', name: 'Workshop Technology and Safety', level: 'university', icon: '🏭', description: 'IMT diploma unit (DRAFT): Workshop Technology and Safety' },
  { id: 'UNI-IMT-DEG-CONTROL', name: 'Control Engineering', level: 'university', icon: '🎛️', description: 'IMT degree unit (DRAFT): Control Engineering' },
  { id: 'UNI-IMT-DEG-ROBOTICS', name: 'Robotics', level: 'university', icon: '🦾', description: 'IMT degree unit (DRAFT): Robotics' },
  { id: 'UNI-IMT-DEG-EMBEDDED', name: 'Embedded Systems', level: 'university', icon: '💾', description: 'IMT degree unit (DRAFT): Embedded Systems' },
  { id: 'UNI-IMT-DEG-AUTOMATION', name: 'Industrial Automation', level: 'university', icon: '🏗️', description: 'IMT degree unit (DRAFT): Industrial Automation' },
  // Mechatronics postgrad units live in the knowledge-explorer portal, so
  // their level is self_directed (portalFromMode: self_directed →
  // knowledge_explorer), matching the KE-IND-* prefix classification.
  { id: 'KE-IND-SMART-MFG', name: 'Smart Manufacturing', level: 'self_directed', icon: '🏭', description: 'IND postgrad unit (DRAFT): Smart Manufacturing' },
  { id: 'KE-IND-IIOT', name: 'Industrial IoT Systems', level: 'self_directed', icon: '📡', description: 'IND postgrad unit (DRAFT): Industrial IoT Systems' },
  { id: 'KE-IND-ADV-ROBOTICS', name: 'Advanced Robotics', level: 'self_directed', icon: '🦾', description: 'IND postgrad unit (DRAFT): Advanced Robotics' },
  { id: 'KE-IND-ENTERPRISE', name: 'Enterprise Systems Integration', level: 'self_directed', icon: '🏢', description: 'IND postgrad unit (DRAFT): Enterprise Systems Integration' },
  // Self-Directed
  { id: 'sd-automotive',       name: 'Automotive Engineering', level: 'self_directed', icon: '🚗', description: 'Automotive systems and engineering' },
  { id: 'sd-german',           name: 'German (Deutsch)',       level: 'self_directed', icon: '🇩🇪', description: 'Self-directed German A1–B1, including automotive workshop vocabulary' },
  { id: 'sd-computer-science', name: 'Computer Science Pro',   level: 'self_directed', icon: '💻', description: 'Self-directed CS from fundamentals to advanced' },
];

export const getSubjectById = (id: string): SubjectDef | undefined =>
  SUBJECTS.find((s) => s.id === id);

export const getSubjectsByLevel = (level: SubjectLevel): SubjectDef[] =>
  SUBJECTS.filter((s) => s.level === level);
