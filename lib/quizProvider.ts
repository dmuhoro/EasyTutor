import { AIQuizQuestion } from '../types/quiz';
import { generateAIQuizBatch } from './aiQuiz';
import { getCacheKey, getCachedQuiz, setCachedQuiz } from './quizCache';
import { getSupabaseClient, logSupabaseError, getAuthenticatedUser } from './supabaseOps';
import { retrieveRelevantChunks } from './retrieval';
import type { RetrievalChunk } from './retrieval/ranking';
import { getActiveLearningMode } from '../src/infrastructure/portalContext';
import { portalFromMode, type LearningMode } from '../src/domain/learning/portal';

const curriculumScopeFor = (mode: LearningMode): string => {
  if (mode === 'high_school') return 'KICD_KCSE';
  if (mode === 'university') return 'HEB_UNIV';
  return 'GLOBAL_OPEN';
};

/**
 * Retrieve the learner's own private chunks for grounding. Retrieval is
 * best-effort: if it fails, we fall back to an ungrounded generic prompt and
 * NO private content enters the request. Grounding only ever marks the payload
 * private when real chunks are included, so a failed read can never leak.
 */
const retrieveQuizGrounding = async (
  topicTitle: string,
  subjectId: string,
): Promise<RetrievalChunk[]> => {
  try {
    const mode = getActiveLearningMode() ?? 'high_school';
    return await retrieveRelevantChunks(
      topicTitle,
      {
        portal_type: portalFromMode(mode),
        curriculum_scope: curriculumScopeFor(mode),
        taxonomy_scope: subjectId,
        mastery_level: 0,
        user_goal: topicTitle,
        active_path: [subjectId],
      },
      { maxChunks: 3 },
    );
  } catch (err) {
    console.warn('[QUIZ] grounding retrieval unavailable; using an ungrounded generic quiz', err);
    return [];
  }
};

export const fetchCachedFromDB = async (topicId: string): Promise<AIQuizQuestion[]> => {
  try {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from('quiz_sessions')
      .select('*')
      .eq('topic_id', topicId)
      .eq('ai_generated', true)
      .limit(10);
      
    if (error) {
      logSupabaseError('quiz_sessions', 'select', error);
      return [];
    }

    if (!data) return [];

    return data.map((row: any) => ({
      question: row.question_text || row.question || '',
      options: row.options || [],
      correctIndex: row.correct_index ?? 0,
      explanation: row.explanation || ''
    })).filter(q => q.question && q.options.length === 4);
  } catch (err) {
    console.error('[DB CACHE FETCH ERROR]', err);
    return [];
  }
};

export const getQuizBatch = async ({
  topicId,
  topicTitle,
  subjectId,
  difficulty,
  count = 5
}: {
  topicId: string;
  topicTitle: string;
  subjectId: string;
  difficulty: string;
  count?: number;
}): Promise<AIQuizQuestion[]> => {
  const key = getCacheKey({ topicTitle, difficulty });

  // 1. Try local cache
  const cached = getCachedQuiz(key);
  if (cached.length > 0) {
    console.log('[QUIZ CACHE HIT]');
    return cached;
  }

  // 2. Try DB cache
  if (topicId) {
    const dbCached = await fetchCachedFromDB(topicId);
    if (dbCached.length > 0) {
      console.log('[DB CACHE HIT]');
      setCachedQuiz(key, dbCached);
      return dbCached;
    }
  }

  // 3. Generate new batch, grounded in the learner's private chunks when any
  //    exist (which forces the local rail via the provenance gate).
  console.log('[QUIZ BATCH] Generating new questions for', topicTitle);
  const groundingChunks = await retrieveQuizGrounding(topicTitle, subjectId);
  const generated = await generateAIQuizBatch({
    topicTitle,
    subjectId,
    difficulty,
    count,
    grounding: { chunks: groundingChunks },
  });

  if (generated.length > 0) {
    setCachedQuiz(key, generated);

    // persist
    if (topicId) {
      const supabase = getSupabaseClient();
      try {
        const user = await getAuthenticatedUser();
        
        await Promise.all(
          generated.map((q) =>
            supabase.from('quiz_sessions').insert({
              user_id: user.id,
              subject_id: subjectId,
              topic_id: topicId,
              question_text: q.question,
              options: q.options,
              correct_index: q.correctIndex,
              explanation: q.explanation,
              ai_generated: true,
              score: 0,
              total: 1
            })
          )
        );
      } catch (e) {
        console.warn('[FALLBACK] Could not persist generated questions', e);
      }
    }
    
    return generated;
  }

  // Never substitute a fabricated question for a failed generation. An empty
  // batch lets the screen show an explicit error instead of recording mastery
  // against invented evidence.
  console.warn('[QUIZ] AI batch unavailable; refusing static-fallback questions');
  return [];
};

export const preloadNextBatch = (params: {
  topicId: string;
  topicTitle: string;
  subjectId: string;
  difficulty: string;
  count?: number;
}) => {
  setTimeout(() => {
    getQuizBatch(params).catch(() => {});
  }, 0);
};
