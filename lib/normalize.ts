import type { CustomRoadmap, RoadmapDay } from '../store/roadmapStore';

export type NormalizedProfile = {
  id?: string;
  email?: string | null;
  onboarding_complete: boolean;
  learning_mode: 'high_school' | 'university' | 'self_directed' | 'unknown';
  is_beta_user: boolean;
};

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number';
}

function isArray(value: unknown): value is unknown[] {
  return Array.isArray(value);
}

export function normalizeProfile(raw: unknown): NormalizedProfile {
  if (!isObject(raw)) {
    return {
      onboarding_complete: false,
      learning_mode: 'unknown',
      is_beta_user: false,
    };
  }

  const learningMode = raw.learning_mode;
  const normalizedLearningMode =
    learningMode === 'high_school' || learningMode === 'university' || learningMode === 'self_directed'
      ? learningMode
      : 'unknown';

  return {
    id: isString(raw.id) ? raw.id : undefined,
    email: isString(raw.email) ? raw.email : null,
    // `isBoolean(x)` only proves the type; returning that predicate would turn
    // an explicit `false` into `true` (an onboarding bypass). Fail closed unless
    // the value is literally `true`.
    onboarding_complete: raw.onboarding_complete === true,
    learning_mode: normalizedLearningMode,
    is_beta_user: raw.is_beta_user === true,
  };
}

export function normalizeRoadmap(raw: unknown): CustomRoadmap | null {
  if (!isObject(raw)) return null;
  const id = isString(raw.id) ? raw.id : undefined;
  const title = isString(raw.title) ? raw.title : undefined;
  const topic = isString(raw.topic) ? raw.topic : undefined;
  const days = isArray(raw.days) ? raw.days : [];
  const createdAt = isString(raw.createdAt) ? raw.createdAt : new Date().toISOString();

  if (!id || !title || !topic) return null;

  return {
    id,
    title,
    topic,
    days: days
      .filter(Boolean)
      .map((d): RoadmapDay | null => {
        if (!isObject(d)) return null;
        return {
          day: isNumber(d.day) ? d.day : 0,
          title: isString(d.title) ? d.title : 'Day',
          tasks: isArray(d.tasks)
            ? d.tasks.filter((t): t is string => isString(t))
            : [],
        };
      })
      .filter((d): d is RoadmapDay => d !== null && isNumber(d.day) && d.day > 0),
    learningMode:
      raw.learningMode === 'high_school' || raw.learningMode === 'university' || raw.learningMode === 'self_directed'
        ? raw.learningMode
        : undefined,
    subjectId: isString(raw.subjectId) ? raw.subjectId : undefined,
    createdAt,
    lastOpenedAt: isString(raw.lastOpenedAt) ? raw.lastOpenedAt : undefined,
    completionStatus:
      raw.completionStatus === 'not_started' || raw.completionStatus === 'in_progress' || raw.completionStatus === 'completed'
        ? raw.completionStatus
        : undefined,
  };
}
