/**
 * Runtime readers for the governed pipeline's `output` payload.
 *
 * The pipeline result is intentionally generic (`output: unknown`) because a
 * single executor serves lessons, quizzes and roadmaps. UI callers still need
 * a concrete shape, so these readers validate the boundary instead of casting
 * `unknown` straight to a UI type.
 */

export interface PipelineRoadmapDay {
  day: number;
  title: string;
  tasks: string[];
}

export interface PipelineRoadmapOutput {
  title?: string;
  days?: PipelineRoadmapDay[];
}

export interface PipelineQuizQuestionOutput {
  question: string;
  options: string[];
  correct: number;
  explanation: string;
  stepByStep?: string;
  notCovered?: boolean;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isRoadmapDay = (value: unknown): value is PipelineRoadmapDay => {
  if (!isRecord(value)) return false;
  return (
    typeof value.day === 'number'
    && typeof value.title === 'string'
    && Array.isArray(value.tasks)
    && value.tasks.every((task) => typeof task === 'string')
  );
};

/** Reads the roadmap-shaped part of a pipeline output. Invalid fields are
 *  dropped so callers can keep their explicit fallbacks. */
export const readRoadmapOutput = (value: unknown): PipelineRoadmapOutput => {
  if (!isRecord(value)) return {};

  return {
    title: typeof value.title === 'string' ? value.title : undefined,
    days: Array.isArray(value.days) ? value.days.filter(isRoadmapDay) : undefined,
  };
};

/** Reads a generated quiz question. Returns null when the required question
 *  and options are missing, matching the old UI guard. */
export const readQuizQuestionOutput = (value: unknown): PipelineQuizQuestionOutput | null => {
  if (!isRecord(value)) return null;
  if (typeof value.question !== 'string' || !Array.isArray(value.options)) return null;

  const options = value.options.filter((option): option is string => typeof option === 'string');
  const correct = typeof value.correct === 'number'
    ? value.correct
    : typeof value.correctIndex === 'number'
      ? value.correctIndex
      : 0;

  return {
    question: value.question,
    options,
    correct,
    explanation: typeof value.explanation === 'string' ? value.explanation : '',
    stepByStep: typeof value.stepByStep === 'string' ? value.stepByStep : undefined,
    notCovered: value.notCovered === true,
  };
};

/**
 * Reads a quiz question only when it is genuinely answerable: at least two
 * string options and not flagged as uncovered. Promotion paths (quiz prefetch)
 * use this so an honest `notCovered` payload can never be shown to the learner
 * as a real, scoreable question (Constitution Article I).
 */
export const readAnswerableQuizQuestionOutput = (value: unknown): PipelineQuizQuestionOutput | null => {
  const parsed = readQuizQuestionOutput(value);
  if (!parsed) return null;
  if (parsed.notCovered === true) return null;
  if (parsed.options.length < 2) return null;
  return parsed;
};
