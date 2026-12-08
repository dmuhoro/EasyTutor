-- ============================================================
-- Sprint 113 (B2) · Layer 1 — Software Engineering curriculum structure
-- Date: 2026-12-08
--
-- Seeds the canonical subjects/topics spine for the School of Software
-- Engineering under the University portal. STRUCTURE ONLY: unit and module
-- titles are factual index terms. No textbook prose, scans or copyrighted
-- text is stored here.
--
-- Idempotent: topic ids are stable UUIDs from lib/stableId.ts
-- (stableHashId('<subject>|<module>')), and a unique (subject_id, title)
-- index makes re-runs an update, never a duplicate. The app derives the
-- same ids offline via sweTopicId(); tests keep them in lockstep.
-- source_status is DRAFT: the UI labels it, it is not an official award.
-- ============================================================

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS topics_subject_title_uidx
  ON public.topics (subject_id, title);

INSERT INTO public.subjects (id, name, icon, level, description, kicd_ref) VALUES
  ('UNI-SWE-PROGRAMMING', 'Programming Foundations', NULL, 'university', 'SWE unit (DRAFT structure): Programming Foundations', 'UNI-SWE'),
  ('UNI-SWE-DSA', 'Data Structures and Algorithms', NULL, 'university', 'SWE unit (DRAFT structure): Data Structures and Algorithms', 'UNI-SWE'),
  ('UNI-SWE-DATABASES', 'Databases', NULL, 'university', 'SWE unit (DRAFT structure): Databases', 'UNI-SWE'),
  ('UNI-SWE-NETWORKS-DISTRIBUTED', 'Networks and Distributed Systems', NULL, 'university', 'SWE unit (DRAFT structure): Networks and Distributed Systems', 'UNI-SWE'),
  ('UNI-SWE-WEB', 'Web Development', NULL, 'university', 'SWE unit (DRAFT structure): Web Development', 'UNI-SWE'),
  ('UNI-SWE-API-WEB3', 'APIs and Web3', NULL, 'university', 'SWE unit (DRAFT structure): APIs and Web3', 'UNI-SWE'),
  ('UNI-SWE-SE-PRACTICE', 'Software Engineering Practice', NULL, 'university', 'SWE unit (DRAFT structure): Software Engineering Practice', 'UNI-SWE'),
  ('UNI-SWE-AI-ML-LLM', 'AI, Machine Learning and LLM Systems', NULL, 'university', 'SWE unit (DRAFT structure): AI, Machine Learning and LLM Systems', 'UNI-SWE'),
  ('UNI-SWE-PROMPT-RAG', 'Prompt Engineering and RAG', NULL, 'university', 'SWE unit (DRAFT structure): Prompt Engineering and RAG', 'UNI-SWE'),
  ('UNI-SWE-CLOUD-GIT', 'Cloud and Git Workflows', NULL, 'university', 'SWE unit (DRAFT structure): Cloud and Git Workflows', 'UNI-SWE'),
  ('UNI-SWE-SECURITY', 'Security', NULL, 'university', 'SWE unit (DRAFT structure): Security', 'UNI-SWE'),
  ('UNI-SWE-PROJECTS-INTERVIEW', 'Projects and Interview Preparation', NULL, 'university', 'SWE unit (DRAFT structure): Projects and Interview Preparation', 'UNI-SWE')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  level = EXCLUDED.level,
  description = EXCLUDED.description,
  kicd_ref = EXCLUDED.kicd_ref;

INSERT INTO public.topics (id, subject_id, title, subtopics, form_level, sort_order) VALUES
  ('dfe18548-6ec6-4da2-8127-98ea3eb892fa', 'UNI-SWE-PROGRAMMING', 'Programming Fundamentals', NULL, 'DRAFT', 1),
  ('d7ac28e5-b26a-4ebd-85c6-16588a0766a3', 'UNI-SWE-PROGRAMMING', 'Control Flow and Functions', NULL, 'DRAFT', 2),
  ('b8643404-4ec2-4f17-86a6-9b13f637d32b', 'UNI-SWE-PROGRAMMING', 'Object-Oriented Programming', NULL, 'DRAFT', 3),
  ('38270343-6b48-470c-836f-344f937f3a4f', 'UNI-SWE-DSA', 'Algorithm Complexity Analysis', NULL, 'DRAFT', 1),
  ('33eb97cd-ff7e-47ff-8c95-2032236a5fbd', 'UNI-SWE-DSA', 'Linear Data Structures', NULL, 'DRAFT', 2),
  ('0789ca60-9e7a-4bf2-89f3-419295045663', 'UNI-SWE-DSA', 'Trees Graphs and Searching', NULL, 'DRAFT', 3),
  ('d9dfa6e1-a7c0-4419-8e1f-12f871a06bfa', 'UNI-SWE-DATABASES', 'Relational Modelling and SQL', NULL, 'DRAFT', 1),
  ('687c72c4-ccb6-4a04-84ca-88c025337dc8', 'UNI-SWE-DATABASES', 'Indexing and Transactions', NULL, 'DRAFT', 2),
  ('92f19940-5146-4a5b-83b7-231be33844ab', 'UNI-SWE-DATABASES', 'NoSQL Data Stores', NULL, 'DRAFT', 3),
  ('9600177a-58f1-4b71-8ef1-2c0beef142fb', 'UNI-SWE-NETWORKS-DISTRIBUTED', 'Networking Fundamentals', NULL, 'DRAFT', 1),
  ('cf2f61b8-0827-44dd-8708-c565c7561686', 'UNI-SWE-NETWORKS-DISTRIBUTED', 'Distributed Systems Concepts', NULL, 'DRAFT', 2),
  ('f2fe88a2-e1f5-459b-830b-1d39d4e42e3e', 'UNI-SWE-NETWORKS-DISTRIBUTED', 'System Design Practice', NULL, 'DRAFT', 3),
  ('2aeb0cd3-3382-4da6-8969-e1755d6ee98a', 'UNI-SWE-WEB', 'HTML and CSS Foundations', NULL, 'DRAFT', 1),
  ('66bfd3e3-d7d7-46bc-8168-455f3e877a90', 'UNI-SWE-WEB', 'JavaScript and Frontend Frameworks', NULL, 'DRAFT', 2),
  ('4818d65e-b853-4c6c-804b-aa32f07b43ca', 'UNI-SWE-WEB', 'Backend Web Development', NULL, 'DRAFT', 3),
  ('75ce464b-4043-462a-858d-b061b5024d65', 'UNI-SWE-API-WEB3', 'REST and GraphQL APIs', NULL, 'DRAFT', 1),
  ('c8be0768-6800-4ab8-80be-3dd021ce3121', 'UNI-SWE-API-WEB3', 'Authentication and API Security', NULL, 'DRAFT', 2),
  ('1d1765e5-1dae-4ed9-80b9-2b3c2ac5b3cf', 'UNI-SWE-API-WEB3', 'Web3 and Smart Contract Basics', NULL, 'DRAFT', 3),
  ('51a347f4-34c1-4dd8-8562-8a2c856505dd', 'UNI-SWE-SE-PRACTICE', 'Software Development Lifecycle', NULL, 'DRAFT', 1),
  ('64738a2b-4cca-44ee-88b9-dec5a04ede0a', 'UNI-SWE-SE-PRACTICE', 'Testing and Code Review', NULL, 'DRAFT', 2),
  ('a3244935-529d-44b3-81b9-0d86f5b19de8', 'UNI-SWE-SE-PRACTICE', 'Agile Delivery Practice', NULL, 'DRAFT', 3),
  ('dadafbe0-4b1e-435d-81c4-b8bd16f84f3e', 'UNI-SWE-AI-ML-LLM', 'Machine Learning Fundamentals', NULL, 'DRAFT', 1),
  ('616c891f-9b95-4d95-8af9-648afcf177b4', 'UNI-SWE-AI-ML-LLM', 'Neural Networks and Deep Learning', NULL, 'DRAFT', 2),
  ('5f3ba8cd-0349-454b-8c72-3d8652844e09', 'UNI-SWE-AI-ML-LLM', 'LLM Systems Overview', NULL, 'DRAFT', 3),
  ('52ce23e1-d51e-4dbc-87d0-de5d28dc21ae', 'UNI-SWE-PROMPT-RAG', 'Prompt Engineering Fundamentals', NULL, 'DRAFT', 1),
  ('996002ee-65e3-4734-8c83-15dafe441913', 'UNI-SWE-PROMPT-RAG', 'Retrieval Augmented Generation', NULL, 'DRAFT', 2),
  ('05fb7aa0-fae9-410f-8f12-3bafffd5cbaf', 'UNI-SWE-PROMPT-RAG', 'AI Evaluation Practice', NULL, 'DRAFT', 3),
  ('ccebb7c7-5120-4f21-8dcb-58e61e0c97f8', 'UNI-SWE-CLOUD-GIT', 'Git and Version Control Workflows', NULL, 'DRAFT', 1),
  ('92758898-c5c6-42e2-87b3-6a7a583c6b7b', 'UNI-SWE-CLOUD-GIT', 'Cloud Deployment Fundamentals', NULL, 'DRAFT', 2),
  ('aae000af-a44e-4e6a-8eae-9ec54f2f9e0a', 'UNI-SWE-CLOUD-GIT', 'CI CD Pipelines', NULL, 'DRAFT', 3),
  ('a045ff02-079c-4b4b-87d9-1449a7d1eb5d', 'UNI-SWE-SECURITY', 'Application Security Fundamentals', NULL, 'DRAFT', 1),
  ('4aec317f-6b24-4546-81c8-f439a51107b5', 'UNI-SWE-SECURITY', 'Cryptography and Secrets Management', NULL, 'DRAFT', 2),
  ('706de7a2-38b1-4989-88dc-6e2ba81f613c', 'UNI-SWE-SECURITY', 'Security Assessment', NULL, 'DRAFT', 3),
  ('fd0b27b9-a2b0-421c-8fbb-c5a590cb0ac5', 'UNI-SWE-PROJECTS-INTERVIEW', 'Portfolio Project Practice', NULL, 'DRAFT', 1),
  ('a96fbbcf-be3b-4d47-8754-268858aa5917', 'UNI-SWE-PROJECTS-INTERVIEW', 'Coding Interview Preparation', NULL, 'DRAFT', 2),
  ('99ff06fa-475e-40c3-8ea1-0639d05e16be', 'UNI-SWE-PROJECTS-INTERVIEW', 'Interview Assessment', NULL, 'DRAFT', 3)
ON CONFLICT (id) DO UPDATE SET
  sort_order = EXCLUDED.sort_order,
  form_level = EXCLUDED.form_level;

COMMIT;
