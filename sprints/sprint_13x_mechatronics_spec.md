# Sprint A — Mechatronics track spec (structure only)

Scope: taxonomy + industrial domain graph + registry parity + derivation
tests. No DB writes, no UI wiring, no landed-migration edits. Sprints B/C/D
are out of scope; Sprint D records refinements (R1, R2) without implementing
them.

Rights guardrail: every title below is a factual index term. Zero
copyrighted prose is committed anywhere in this track.

Status: `DRAFT` until a named human reviews the taxonomy. Never presented
as an official award.

## R1 — Unified DomainNodeId (approved, implemented in Sprint A)

One shared type, no translation, no aliases:

- Source: `src/domain/industrialist/graph.ts` → `DomainNodeId`
- Members: `cyber_physical` | `machine_cell` | `factory_ops` | `enterprise_capital`
- Referenced (type-only) by all chunk/document metadata typing:
  `lib/knowledge.ts` (`ChunkMetadata.domainNode?`),
  `src/rag/documentProcessor.ts` (`DocumentChunk.metadata?`),
  `scripts/rag/governedImporter.ts` (chunk metadata literal).
- Cycle detection reuses `src/domain/learning/prerequisites.ts` (`hasCycle`).

## R2 — Sprint D threading (approved, NOT implemented in Sprint A)

Sprint D adds Tier (`diploma` | `degree` | `postgrad`) and Domain Node
selectors to `screens/tabs/library.tsx` and threads the same keys through
`lib/library.ts` and `scripts/rag/governedImporter.ts` with deterministic
defaults. Sprint A only carries the `tier` and `domainNode` fields on the
unit so the keys exist to thread.

## 4-node DAG

Edges (`src/domain/industrialist/graph.ts`, `DOMAIN_EDGES`):

- `cyber_physical` → `machine_cell`
- `machine_cell` → `factory_ops`
- `factory_ops` → `enterprise_capital`

Acyclic by construction. Test: `hasCycle` accepts the DAG, rejects a cyclic
fixture (adds `enterprise_capital` → `cyber_physical`).

## Units — UNI-IMT-* (university portal, 11)

### Diploma, TVET level 6 `071606T4IMT` (7)

| id | title | domainNode |
|---|---|---|
| `UNI-IMT-DIP-FOUNDATIONS` | Mechatronics Foundations | `cyber_physical` |
| `UNI-IMT-DIP-ELECTRICAL` | Electrical Systems | `machine_cell` |
| `UNI-IMT-DIP-ELECTRONICS` | Electronics and Sensors | `machine_cell` |
| `UNI-IMT-DIP-MECHANICAL` | Mechanical Fitting and Assembly | `machine_cell` |
| `UNI-IMT-DIP-PLC` | PLC Control Systems | `factory_ops` |
| `UNI-IMT-DIP-MAINTENANCE` | Plant Maintenance Practice | `factory_ops` |
| `UNI-IMT-DIP-WORKSHOP` | Workshop Technology and Safety | `factory_ops` |

Modules per unit (3 each, `topics.title` index terms):

- Foundations: Introduction to Mechatronics; Measurement and Units; Engineering Sketching Basics
- Electrical: DC Circuits; AC Circuits; Electrical Installation Practice
- Electronics: Semiconductor Devices; Sensor Types and Signals; Measurement Instruments
- Mechanical: Hand Tools and Fitting; Fasteners and Assembly; Bearings and Transmissions
- PLC: PLC Hardware Basics; Ladder Logic Fundamentals; Timers Counters and Sequencing
- Maintenance: Preventive Maintenance; Fault Diagnosis Practice; Maintenance Documentation
- Workshop: Workshop Safety Practice; Machining Basics; Welding Basics

### Degree (4)

| id | title | domainNode |
|---|---|---|
| `UNI-IMT-DEG-CONTROL` | Control Engineering | `cyber_physical` |
| `UNI-IMT-DEG-ROBOTICS` | Robotics | `machine_cell` |
| `UNI-IMT-DEG-EMBEDDED` | Embedded Systems | `cyber_physical` |
| `UNI-IMT-DEG-AUTOMATION` | Industrial Automation | `factory_ops` |

Modules per unit (3 each):

- Control: Feedback Control Theory; Transfer Functions and Stability; PID Controller Tuning
- Robotics: Robot Kinematics Basics; Robot Programming Practice; End Effectors and Grippers
- Embedded: Microcontroller Architecture; C Programming for Microcontrollers; Interfacing and Peripherals
- Automation: SCADA Supervision Basics; Industrial Networks; Automated Cell Design

## Units — KE-IND-* (knowledge-explorer portal, postgrad, 4)

| id | title | domainNode |
|---|---|---|
| `KE-IND-SMART-MFG` | Smart Manufacturing | `factory_ops` |
| `KE-IND-IIOT` | Industrial IoT Systems | `cyber_physical` |
| `KE-IND-ADV-ROBOTICS` | Advanced Robotics | `machine_cell` |
| `KE-IND-ENTERPRISE` | Enterprise Systems Integration | `enterprise_capital` |

Modules per unit (3 each):

- Smart Mfg: Digital Twin Concepts; Manufacturing Execution Systems; Predictive Maintenance Analytics
- IIoT: IoT Sensor Networks; Edge Computing Basics; Industrial Data Protocols
- Adv Robotics: Mobile Robot Navigation; Robot Vision Basics; Collaborative Robot Safety
- Enterprise: ERP and Plant Integration; Production Planning Basics; Lifecycle Cost Analysis

## Registry mapping

- `IMT_SCHOOL` (`UNI-IMT`, School of Mechatronics; departments Diploma
  (TVET) / Degree) → `CANONICAL_CURRICULUM.UNIVERSITY.schools`,
  `TAXONOMIES.university.schools`.
- `IND_DOMAIN` (`KE-IND`, Industrial Mechatronics; 4 paths) →
  `CANONICAL_CURRICULUM.KNOWLEDGE_EXPLORER.domains`,
  `TAXONOMIES.knowledge_explorer` domains.
- `constants/subjects.ts`: 11 `UNI-IMT-*` (`university`) + 4 `KE-IND-*`
  (`self_directed` → `knowledge_explorer` portal).
- `constants/topics.ts`: 45 rows (3 per unit), titles mirror the taxonomy
  exactly. Do not paraphrase.
- Topic ids: `mechatronicsTopicId(subjectId, moduleTitle)` =
  `stableHashId(subjectId|moduleTitle)`; a future seed migration embeds the
  same ids (lockstep pinned now, seed lands later).

## Tests (Sprint A)

`tests/knowledge/mechatronicsCurriculum.test.ts`:

- Registries carry `IMT_SCHOOL` / `KE-IND`; 15 units (7 diploma, 4 degree,
  4 postgrad); unique ids; non-empty unique modules; `DRAFT` status.
- Portal classification: `UNI-IMT-*` → `university` only; `KE-IND-*` →
  `knowledge_explorer` only.
- `mechatronicsTopicId` deterministic UUID per module, unique across the
  corpus; unknown subjects resolve empty.
- Graph: `industrialistHasCycle(DOMAIN_EDGES)` is `false`; cyclic fixture
  is `true`.
- Lockstep: every `SUBJECTS` / `TOPICS` row for the 15 units matches the
  taxonomy id-for-id, title-for-title.

## Explicitly out of scope

DB writes, migrations, UI wiring (`screens/`, `app/`, pickers, roadmap,
quiz), library selectors (Sprint D), pack/drill runtime, facade migration,
hosted seed, device proof. Stop before Sprint B.
