import { SWE_DIAGNOSTIC_BANK, scoreSweDiagnostic, type SweDiagnosticResponse } from './diagnosticBank';
import { SWE_PREREQ_EDGES } from './skillGraph';
import {
  runSubjectJourney,
  type JourneyEvidence,
  type JourneyState,
} from '../learning/subjectJourney';

export type { JourneyEvidence, JourneyState } from '../learning/subjectJourney';

/** SWE entry point — same state machine as Mathematics/Physics, different fixtures. */
export function runSweJourney(
  target: string,
  diagnosticResponses: SweDiagnosticResponse[],
  masteryEvidence: JourneyEvidence[],
  now: Date = new Date(),
): JourneyState {
  return runSubjectJourney({
    target,
    items: SWE_DIAGNOSTIC_BANK,
    responses: diagnosticResponses,
    score: scoreSweDiagnostic,
    edges: SWE_PREREQ_EDGES,
    evidence: masteryEvidence,
    now,
  });
}
