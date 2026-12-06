-- ============================================================
-- Sprint 106 · Layer 1 — Automotive Engineering curriculum structure
-- Date: 2026-12-06
--
-- Seeds the canonical subjects/topics spine for the School of Automotive
-- Engineering under the University portal. STRUCTURE ONLY: unit and module
-- titles are factual index terms derived from the learner's private folder
-- names. No textbook prose, scans or copyrighted text is stored here.
--
-- Idempotent: topic ids are stable UUIDs from lib/stableId.ts
-- (stableHashId('<subject>|<module>')), and a unique (subject_id, title)
-- index makes re-runs an update, never a duplicate. The app derives the
-- same ids offline via automotiveTopicId(); tests keep them in lockstep.
-- source_status is DRAFT: the UI labels it, it is not an official award.
-- ============================================================

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS topics_subject_title_uidx
  ON public.topics (subject_id, title);

INSERT INTO public.subjects (id, name, icon, level, description, kicd_ref) VALUES
  ('UNI-AUTO-COMMUNICATION-SKILLS', 'Communication Skills', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Communication Skills', 'UNI-AUTO'),
  ('UNI-AUTO-DIGITAL-LITERACY', 'Digital Literacy', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Digital Literacy', 'UNI-AUTO'),
  ('UNI-AUTO-ENTREPRENEURSHIP-SKILLS', 'Entrepreneurship Skills', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Entrepreneurship Skills', 'UNI-AUTO'),
  ('UNI-AUTO-WORK-ETHICS-AND-PRACTICES', 'Work Ethics and Practices', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Work Ethics and Practices', 'UNI-AUTO'),
  ('UNI-AUTO-AUTOMOTIVE-ENGINEERING-SCIENCE', 'Automotive Engineering Science Principles', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Automotive Engineering Science Principles', 'UNI-AUTO'),
  ('UNI-AUTO-ENGINE', 'Engine', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Engine', 'UNI-AUTO'),
  ('UNI-AUTO-ENGINEERING-DRAWING', 'Engineering Drawing', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Engineering Drawing', 'UNI-AUTO'),
  ('UNI-AUTO-ENGINEERING-MATHEMATICS', 'Engineering Mathematics', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Engineering Mathematics', 'UNI-AUTO'),
  ('UNI-AUTO-VEHICLE-BASIC-MAINTENANCE', 'Vehicle Basic Maintenance', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Vehicle Basic Maintenance', 'UNI-AUTO'),
  ('UNI-AUTO-VEHICLE-BRAKING-SYSTEM', 'Vehicle Braking System', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Vehicle Braking System', 'UNI-AUTO'),
  ('UNI-AUTO-VEHICLE-ELECTRICAL-SYSTEMS', 'Vehicle Electrical Systems', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Vehicle Electrical Systems', 'UNI-AUTO'),
  ('UNI-AUTO-VEHICLE-FUEL-SYSTEM', 'Vehicle Fuel System', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Vehicle Fuel System', 'UNI-AUTO'),
  ('UNI-AUTO-VEHICLE-STEERING-SYSTEMS', 'Vehicle Steering Systems', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Vehicle Steering Systems', 'UNI-AUTO'),
  ('UNI-AUTO-VEHICLE-SUSPENSION-SYSTEM', 'Vehicle Suspension System', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Vehicle Suspension System', 'UNI-AUTO'),
  ('UNI-AUTO-VEHICLE-TRANSMISSION-SYSTEMS', 'Vehicle Transmission Systems', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Vehicle Transmission Systems', 'UNI-AUTO'),
  ('UNI-AUTO-WORKSHOP-TECHNOLOGY', 'Workshop Technology', NULL, 'university', 'Automotive Engineering unit (DRAFT structure): Workshop Technology', 'UNI-AUTO')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  level = EXCLUDED.level,
  description = EXCLUDED.description,
  kicd_ref = EXCLUDED.kicd_ref;

INSERT INTO public.topics (id, subject_id, title, subtopics, form_level, sort_order) VALUES
  ('1270c3b0-2a74-4b1f-8804-38af3ce4bfcf', 'UNI-AUTO-COMMUNICATION-SKILLS', 'Oral Communication', NULL, 'DRAFT', 1),
  ('69403580-00db-4da9-899b-0829691c623a', 'UNI-AUTO-COMMUNICATION-SKILLS', 'Written Communication', NULL, 'DRAFT', 2),
  ('165fc727-f8a3-439b-8efc-64bc0ff27bb2', 'UNI-AUTO-COMMUNICATION-SKILLS', 'Communication Skills Assessment', NULL, 'DRAFT', 3),
  ('24f3502a-9802-41c8-8cf1-01e2bcf5a1e2', 'UNI-AUTO-DIGITAL-LITERACY', 'Digital Literacy Fundamentals', NULL, 'DRAFT', 1),
  ('b6d52fe0-0cb2-4118-8a67-1ef8b2985009', 'UNI-AUTO-DIGITAL-LITERACY', 'Digital Literacy Assessment', NULL, 'DRAFT', 2),
  ('3197d8b4-15bc-4e2a-842b-669e464497ee', 'UNI-AUTO-ENTREPRENEURSHIP-SKILLS', 'Entrepreneurial Skills', NULL, 'DRAFT', 1),
  ('fef05487-7794-4e18-8964-fa9f6695f2af', 'UNI-AUTO-ENTREPRENEURSHIP-SKILLS', 'Business Planning', NULL, 'DRAFT', 2),
  ('92bf604b-d861-4c8d-8ade-8cc66b115dc8', 'UNI-AUTO-ENTREPRENEURSHIP-SKILLS', 'Entrepreneurship Assessment', NULL, 'DRAFT', 3),
  ('c0dff26d-b2af-4aa0-8270-08cd737ffd0e', 'UNI-AUTO-WORK-ETHICS-AND-PRACTICES', 'Workplace Ethics', NULL, 'DRAFT', 1),
  ('9d3784be-ef77-4128-8240-55967dbe56d6', 'UNI-AUTO-WORK-ETHICS-AND-PRACTICES', 'Professional Practice', NULL, 'DRAFT', 2),
  ('1c69960b-d16c-429c-8d05-9497edc5a897', 'UNI-AUTO-WORK-ETHICS-AND-PRACTICES', 'Work Ethics Assessment', NULL, 'DRAFT', 3),
  ('d404ed97-670f-4127-830b-0cb03c03dfbe', 'UNI-AUTO-AUTOMOTIVE-ENGINEERING-SCIENCE', 'Mechanical Engineering Principles', NULL, 'DRAFT', 1),
  ('47fd09b6-0260-4daa-859d-341c495e3661', 'UNI-AUTO-AUTOMOTIVE-ENGINEERING-SCIENCE', 'Motor Vehicle Engineering Science', NULL, 'DRAFT', 2),
  ('dc0987b1-8c9e-437a-8097-e4cb59a7fa2c', 'UNI-AUTO-AUTOMOTIVE-ENGINEERING-SCIENCE', 'Applied Automotive Science', NULL, 'DRAFT', 3),
  ('6f05a695-6124-46e3-8e21-e076c039ec79', 'UNI-AUTO-ENGINE', 'Engine Components', NULL, 'DRAFT', 1),
  ('ad4352bb-22ed-4f9c-8fae-1d27cf21a158', 'UNI-AUTO-ENGINE', 'Cooling Systems', NULL, 'DRAFT', 2),
  ('47131e57-db74-4742-8c67-89151397a5a9', 'UNI-AUTO-ENGINE', 'Engine Service and Repair', NULL, 'DRAFT', 3),
  ('e3e803ea-b926-4ccf-8ace-7f259d0f7faa', 'UNI-AUTO-ENGINEERING-DRAWING', 'Engineering Drawing Fundamentals', NULL, 'DRAFT', 1),
  ('e2a75de5-a762-4bdc-85c5-16398a0a98c2', 'UNI-AUTO-ENGINEERING-DRAWING', 'Parts and Assembly Drawing', NULL, 'DRAFT', 2),
  ('435ba315-ab88-4f51-88d3-6c44eed37376', 'UNI-AUTO-ENGINEERING-DRAWING', 'Assembly Practice', NULL, 'DRAFT', 3),
  ('f5dd1534-fca9-4284-8974-77b0e28787b8', 'UNI-AUTO-ENGINEERING-MATHEMATICS', 'Engineering Mathematics Fundamentals', NULL, 'DRAFT', 1),
  ('83f4dbaf-ea9f-4ee7-896b-85486e843a97', 'UNI-AUTO-ENGINEERING-MATHEMATICS', 'Applied Engineering Mathematics', NULL, 'DRAFT', 2),
  ('91b6b7d4-885b-4468-89ed-a3bc1a02db3d', 'UNI-AUTO-ENGINEERING-MATHEMATICS', 'Engineering Mathematics Assessment', NULL, 'DRAFT', 3),
  ('2502544c-9a05-4be1-8f07-efadbf07003e', 'UNI-AUTO-VEHICLE-BASIC-MAINTENANCE', 'Vehicle Maintenance Fundamentals', NULL, 'DRAFT', 1),
  ('56d42400-7e18-4289-88cc-0689c4fc4689', 'UNI-AUTO-VEHICLE-BASIC-MAINTENANCE', 'Automotive Maintenance Practice', NULL, 'DRAFT', 2),
  ('5d18668e-5a58-4513-8740-a39da7703c91', 'UNI-AUTO-VEHICLE-BASIC-MAINTENANCE', 'Maintenance Assessment', NULL, 'DRAFT', 3),
  ('052d7e30-225c-4ee5-8771-50d52779ac26', 'UNI-AUTO-VEHICLE-BRAKING-SYSTEM', 'Braking System Fundamentals', NULL, 'DRAFT', 1),
  ('014e5d1d-a23e-4f4c-8370-3251a37ccc69', 'UNI-AUTO-VEHICLE-BRAKING-SYSTEM', 'Drum Brakes', NULL, 'DRAFT', 2),
  ('af374b0c-3df9-463c-82ce-3d30dc31c148', 'UNI-AUTO-VEHICLE-BRAKING-SYSTEM', 'ABS and Brake Boosters', NULL, 'DRAFT', 3),
  ('dab36698-3990-4152-8323-47ca045487ea', 'UNI-AUTO-VEHICLE-BRAKING-SYSTEM', 'Brake Troubleshooting', NULL, 'DRAFT', 4),
  ('d3389ca8-dac4-4f41-89fc-a3e9aefccbf9', 'UNI-AUTO-VEHICLE-ELECTRICAL-SYSTEMS', 'Electrical Systems Maintenance', NULL, 'DRAFT', 1),
  ('4c5e0025-ca76-4c0d-8628-9c2807d4ac22', 'UNI-AUTO-VEHICLE-ELECTRICAL-SYSTEMS', 'Automotive Electrical Circuits', NULL, 'DRAFT', 2),
  ('0b706710-a947-48c9-8237-afd9a4c720e9', 'UNI-AUTO-VEHICLE-ELECTRICAL-SYSTEMS', 'Electrical Systems Assessment', NULL, 'DRAFT', 3),
  ('d9edbe6e-0669-4bcc-8f84-a5a2df47d93b', 'UNI-AUTO-VEHICLE-FUEL-SYSTEM', 'Fuel System Fundamentals', NULL, 'DRAFT', 1),
  ('7e0fb261-87fe-47bc-89f1-15ddf50e6a1e', 'UNI-AUTO-VEHICLE-FUEL-SYSTEM', 'Fuel System Service', NULL, 'DRAFT', 2),
  ('db015321-23f7-4998-88f6-fab9fef8fcb9', 'UNI-AUTO-VEHICLE-STEERING-SYSTEMS', 'Steering System Fundamentals', NULL, 'DRAFT', 1),
  ('79bc9f5c-219e-489a-8822-27c69a4b58f6', 'UNI-AUTO-VEHICLE-STEERING-SYSTEMS', 'Steering System Service', NULL, 'DRAFT', 2),
  ('89014294-3015-47e9-8914-e57db916e97e', 'UNI-AUTO-VEHICLE-SUSPENSION-SYSTEM', 'Suspension System Fundamentals', NULL, 'DRAFT', 1),
  ('f83ab711-e50d-4a72-8d37-2d63de375293', 'UNI-AUTO-VEHICLE-SUSPENSION-SYSTEM', 'MacPherson Strut', NULL, 'DRAFT', 2),
  ('ba76960b-af93-42dc-85e5-84d75a1aa8d7', 'UNI-AUTO-VEHICLE-SUSPENSION-SYSTEM', 'Suspension Service', NULL, 'DRAFT', 3),
  ('87cece7f-38dd-4ae1-8f13-749ebf9c8961', 'UNI-AUTO-VEHICLE-TRANSMISSION-SYSTEMS', 'Manual Gearbox', NULL, 'DRAFT', 1),
  ('b9e73ce7-1d68-4168-848f-7d8fc6508d40', 'UNI-AUTO-VEHICLE-TRANSMISSION-SYSTEMS', 'Propeller Shaft Alignment', NULL, 'DRAFT', 2),
  ('dac23184-6a0f-4306-80cd-728235d1848a', 'UNI-AUTO-VEHICLE-TRANSMISSION-SYSTEMS', 'Transmission Service', NULL, 'DRAFT', 3),
  ('574356cb-5baf-424e-8cec-9485a2f2290a', 'UNI-AUTO-VEHICLE-TRANSMISSION-SYSTEMS', 'Transmission Systems Assessment', NULL, 'DRAFT', 4),
  ('65726b7a-64b3-4f7a-81c1-5400c9269af4', 'UNI-AUTO-WORKSHOP-TECHNOLOGY', 'Manufacturing Processes', NULL, 'DRAFT', 1),
  ('8eb097fe-f645-4780-88f5-107e75061f7f', 'UNI-AUTO-WORKSHOP-TECHNOLOGY', 'Workshop Practice', NULL, 'DRAFT', 2),
  ('a6fcfede-005c-4403-86a0-aadda64953e1', 'UNI-AUTO-WORKSHOP-TECHNOLOGY', 'Workshop Technology Assessment', NULL, 'DRAFT', 3)
ON CONFLICT (id) DO UPDATE SET
  sort_order = EXCLUDED.sort_order,
  form_level = EXCLUDED.form_level;

COMMIT;
