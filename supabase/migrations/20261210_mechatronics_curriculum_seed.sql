-- ============================================================
-- Mechatronics track, Sprint B — curriculum seed (structure only)
-- Date: 2026-12-10
--
-- Seeds the canonical subjects/topics spine for the School of
-- Mechatronics (`UNI-IMT-*`, 7 diploma + 4 degree) and the Industrial
-- Mechatronics postgrad units (`KE-IND-*`, 4) under the University portal
-- level. STRUCTURE ONLY: unit and module titles are factual index terms.
-- No textbook prose, scans or copyrighted text is stored here.
--
-- Forward-only: no landed migration is edited by this file.
--
-- Idempotent: topic ids are stable UUIDs from lib/stableId.ts
-- (stableHashId('<subject>|<module>') via mechatronicsTopicId()), and a
-- unique (subject_id, title) index makes re-runs an update, never a
-- duplicate. The app derives the same ids offline via
-- mechatronicsTopicId(); tests keep them in lockstep.
-- kicd_ref is 'UNI-IMT', level is 'university', form_level is 'DRAFT':
-- the UI labels DRAFT, it is not an official award.
-- ============================================================

BEGIN;

CREATE UNIQUE INDEX IF NOT EXISTS topics_subject_title_uidx
  ON public.topics (subject_id, title);

INSERT INTO public.subjects (id, name, icon, level, description, kicd_ref) VALUES
  ('UNI-IMT-DIP-FOUNDATIONS', 'Mechatronics Foundations', NULL, 'university', 'IMT unit (DRAFT structure): Mechatronics Foundations', 'UNI-IMT'),
  ('UNI-IMT-DIP-ELECTRICAL', 'Electrical Systems', NULL, 'university', 'IMT unit (DRAFT structure): Electrical Systems', 'UNI-IMT'),
  ('UNI-IMT-DIP-ELECTRONICS', 'Electronics and Sensors', NULL, 'university', 'IMT unit (DRAFT structure): Electronics and Sensors', 'UNI-IMT'),
  ('UNI-IMT-DIP-MECHANICAL', 'Mechanical Fitting and Assembly', NULL, 'university', 'IMT unit (DRAFT structure): Mechanical Fitting and Assembly', 'UNI-IMT'),
  ('UNI-IMT-DIP-PLC', 'PLC Control Systems', NULL, 'university', 'IMT unit (DRAFT structure): PLC Control Systems', 'UNI-IMT'),
  ('UNI-IMT-DIP-MAINTENANCE', 'Plant Maintenance Practice', NULL, 'university', 'IMT unit (DRAFT structure): Plant Maintenance Practice', 'UNI-IMT'),
  ('UNI-IMT-DIP-WORKSHOP', 'Workshop Technology and Safety', NULL, 'university', 'IMT unit (DRAFT structure): Workshop Technology and Safety', 'UNI-IMT'),
  ('UNI-IMT-DEG-CONTROL', 'Control Engineering', NULL, 'university', 'IMT unit (DRAFT structure): Control Engineering', 'UNI-IMT'),
  ('UNI-IMT-DEG-ROBOTICS', 'Robotics', NULL, 'university', 'IMT unit (DRAFT structure): Robotics', 'UNI-IMT'),
  ('UNI-IMT-DEG-EMBEDDED', 'Embedded Systems', NULL, 'university', 'IMT unit (DRAFT structure): Embedded Systems', 'UNI-IMT'),
  ('UNI-IMT-DEG-AUTOMATION', 'Industrial Automation', NULL, 'university', 'IMT unit (DRAFT structure): Industrial Automation', 'UNI-IMT'),
  ('KE-IND-SMART-MFG', 'Smart Manufacturing', NULL, 'university', 'IND postgrad unit (DRAFT structure): Smart Manufacturing', 'UNI-IMT'),
  ('KE-IND-IIOT', 'Industrial IoT Systems', NULL, 'university', 'IND postgrad unit (DRAFT structure): Industrial IoT Systems', 'UNI-IMT'),
  ('KE-IND-ADV-ROBOTICS', 'Advanced Robotics', NULL, 'university', 'IND postgrad unit (DRAFT structure): Advanced Robotics', 'UNI-IMT'),
  ('KE-IND-ENTERPRISE', 'Enterprise Systems Integration', NULL, 'university', 'IND postgrad unit (DRAFT structure): Enterprise Systems Integration', 'UNI-IMT')
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  level = EXCLUDED.level,
  description = EXCLUDED.description,
  kicd_ref = EXCLUDED.kicd_ref;

INSERT INTO public.topics (id, subject_id, title, subtopics, form_level, sort_order) VALUES
  ('0bebedc5-a51a-4a69-8ef1-07aca006d83f', 'UNI-IMT-DIP-FOUNDATIONS', 'Introduction to Mechatronics', NULL, 'DRAFT', 1),
  ('11ed268c-f05e-4b8f-81b3-dd03023c221c', 'UNI-IMT-DIP-FOUNDATIONS', 'Measurement and Units', NULL, 'DRAFT', 2),
  ('e0a0392d-8773-4ceb-87d3-c5c668142619', 'UNI-IMT-DIP-FOUNDATIONS', 'Engineering Sketching Basics', NULL, 'DRAFT', 3),
  ('32535a96-de3b-4783-8c68-fd15019ef12a', 'UNI-IMT-DIP-ELECTRICAL', 'DC Circuits', NULL, 'DRAFT', 1),
  ('3f983b7e-ec87-4efe-831f-55801c20a97d', 'UNI-IMT-DIP-ELECTRICAL', 'AC Circuits', NULL, 'DRAFT', 2),
  ('dcdc1d01-faa6-49f4-867a-c4f5c783f606', 'UNI-IMT-DIP-ELECTRICAL', 'Electrical Installation Practice', NULL, 'DRAFT', 3),
  ('a0b7e1aa-40dc-4e4f-806b-efe5e084ffe9', 'UNI-IMT-DIP-ELECTRONICS', 'Semiconductor Devices', NULL, 'DRAFT', 1),
  ('21cec41c-56fa-4752-8734-134e77b9ac6e', 'UNI-IMT-DIP-ELECTRONICS', 'Sensor Types and Signals', NULL, 'DRAFT', 2),
  ('dee3dd5b-6658-4972-88bb-d429354cd6dd', 'UNI-IMT-DIP-ELECTRONICS', 'Measurement Instruments', NULL, 'DRAFT', 3),
  ('b0d61460-7686-403f-8650-c45f275de49f', 'UNI-IMT-DIP-MECHANICAL', 'Hand Tools and Fitting', NULL, 'DRAFT', 1),
  ('9fd1eb6a-01f1-4d52-8e20-263890d3a9cc', 'UNI-IMT-DIP-MECHANICAL', 'Fasteners and Assembly', NULL, 'DRAFT', 2),
  ('57257d59-e8d6-4c82-8ff3-e1db300c0aeb', 'UNI-IMT-DIP-MECHANICAL', 'Bearings and Transmissions', NULL, 'DRAFT', 3),
  ('d7d50d43-99b3-426b-8e66-6f2861996fae', 'UNI-IMT-DIP-PLC', 'PLC Hardware Basics', NULL, 'DRAFT', 1),
  ('3be5ffd3-be61-4f4f-8584-309ce957bf23', 'UNI-IMT-DIP-PLC', 'Ladder Logic Fundamentals', NULL, 'DRAFT', 2),
  ('8019f08c-6524-464d-853d-36c1e53db7c9', 'UNI-IMT-DIP-PLC', 'Timers Counters and Sequencing', NULL, 'DRAFT', 3),
  ('9a7067d5-7ba5-4281-81d5-e5540626e957', 'UNI-IMT-DIP-MAINTENANCE', 'Preventive Maintenance', NULL, 'DRAFT', 1),
  ('9b201438-7b03-41cd-8023-d5f50733d5f5', 'UNI-IMT-DIP-MAINTENANCE', 'Fault Diagnosis Practice', NULL, 'DRAFT', 2),
  ('38a6c356-ddcb-4575-856d-e6230672f8cb', 'UNI-IMT-DIP-MAINTENANCE', 'Maintenance Documentation', NULL, 'DRAFT', 3),
  ('4e9a4260-336a-4556-8df0-27367105b7b6', 'UNI-IMT-DIP-WORKSHOP', 'Workshop Safety Practice', NULL, 'DRAFT', 1),
  ('3815bf23-9648-4292-8e5d-bdb1ce5db1c5', 'UNI-IMT-DIP-WORKSHOP', 'Machining Basics', NULL, 'DRAFT', 2),
  ('bd95215d-462e-49ea-8bbb-98b7f3c3ea38', 'UNI-IMT-DIP-WORKSHOP', 'Welding Basics', NULL, 'DRAFT', 3),
  ('5e5ee2e3-7d83-4403-83dd-26e0cbe1b7e6', 'UNI-IMT-DEG-CONTROL', 'Feedback Control Theory', NULL, 'DRAFT', 1),
  ('9195672c-66a3-4a16-8736-1d3af739d142', 'UNI-IMT-DEG-CONTROL', 'Transfer Functions and Stability', NULL, 'DRAFT', 2),
  ('56e3478e-f25d-46be-84be-e1304931fd3d', 'UNI-IMT-DEG-CONTROL', 'PID Controller Tuning', NULL, 'DRAFT', 3),
  ('e9654e6f-29a4-466d-80c1-7802031a74dc', 'UNI-IMT-DEG-ROBOTICS', 'Robot Kinematics Basics', NULL, 'DRAFT', 1),
  ('97a2c6d0-13e1-42e2-8443-d432aa84d8b3', 'UNI-IMT-DEG-ROBOTICS', 'Robot Programming Practice', NULL, 'DRAFT', 2),
  ('33fd0c5d-1fec-4cf4-8c11-00a942ea1852', 'UNI-IMT-DEG-ROBOTICS', 'End Effectors and Grippers', NULL, 'DRAFT', 3),
  ('a3183e49-ab71-4d95-8869-d3dc4f891cee', 'UNI-IMT-DEG-EMBEDDED', 'Microcontroller Architecture', NULL, 'DRAFT', 1),
  ('80d0a2b9-40f3-4e7c-8023-6cc5c0c46136', 'UNI-IMT-DEG-EMBEDDED', 'C Programming for Microcontrollers', NULL, 'DRAFT', 2),
  ('26ae82c1-cd37-4b68-8b99-c9a9e3e5dd2a', 'UNI-IMT-DEG-EMBEDDED', 'Interfacing and Peripherals', NULL, 'DRAFT', 3),
  ('5f1d2eec-bd4e-4b15-8253-b5f90d6bc902', 'UNI-IMT-DEG-AUTOMATION', 'SCADA Supervision Basics', NULL, 'DRAFT', 1),
  ('2547229f-0364-4a9c-8623-f80328abfc2c', 'UNI-IMT-DEG-AUTOMATION', 'Industrial Networks', NULL, 'DRAFT', 2),
  ('45ca7c5e-bdbf-4526-8875-f978f28a0284', 'UNI-IMT-DEG-AUTOMATION', 'Automated Cell Design', NULL, 'DRAFT', 3),
  ('7e6f2934-0e22-493e-804d-b00a7c91c272', 'KE-IND-SMART-MFG', 'Digital Twin Concepts', NULL, 'DRAFT', 1),
  ('add91222-65b9-4ca2-8860-0e8003933ec4', 'KE-IND-SMART-MFG', 'Manufacturing Execution Systems', NULL, 'DRAFT', 2),
  ('e980ec53-3718-4be2-8e98-d7b111a81846', 'KE-IND-SMART-MFG', 'Predictive Maintenance Analytics', NULL, 'DRAFT', 3),
  ('d27fcece-4ef4-445d-8c8b-5a931174632c', 'KE-IND-IIOT', 'IoT Sensor Networks', NULL, 'DRAFT', 1),
  ('96433e95-b1b8-4458-87fb-cacd48fb23fd', 'KE-IND-IIOT', 'Edge Computing Basics', NULL, 'DRAFT', 2),
  ('f44ad6cc-7393-43b8-87d9-257468ddca75', 'KE-IND-IIOT', 'Industrial Data Protocols', NULL, 'DRAFT', 3),
  ('2a2ac3cc-1fe0-42e6-85ca-b12a391b36a3', 'KE-IND-ADV-ROBOTICS', 'Mobile Robot Navigation', NULL, 'DRAFT', 1),
  ('28ff56e8-f3af-4fc7-8b50-292f1c9fd5b0', 'KE-IND-ADV-ROBOTICS', 'Robot Vision Basics', NULL, 'DRAFT', 2),
  ('e6f9688d-c0c3-42d5-863a-ba58a7bd3b53', 'KE-IND-ADV-ROBOTICS', 'Collaborative Robot Safety', NULL, 'DRAFT', 3),
  ('c206ea01-d365-46b9-8163-6cb8966b61ca', 'KE-IND-ENTERPRISE', 'ERP and Plant Integration', NULL, 'DRAFT', 1),
  ('8a1dd75f-f1e9-4cef-8bf4-3bb07cf6c44f', 'KE-IND-ENTERPRISE', 'Production Planning Basics', NULL, 'DRAFT', 2),
  ('85960e9d-b735-49d0-82a3-374d3dcb377e', 'KE-IND-ENTERPRISE', 'Lifecycle Cost Analysis', NULL, 'DRAFT', 3)
ON CONFLICT (id) DO UPDATE SET
  sort_order = EXCLUDED.sort_order,
  form_level = EXCLUDED.form_level;

COMMIT;
