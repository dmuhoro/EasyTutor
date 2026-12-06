import { AIQuizQuestion } from '../types/quiz';
import { askTutor } from './api';
import { buildCitation } from './retrieval';
import type { RetrievalChunk } from './retrieval/ranking';

/** A grounded request: the prompt is built only from these private chunks. */
export interface QuizGrounding {
  chunks: RetrievalChunk[];
}

interface GroundingBlock {
  prompt: string;
  citations: string[];
}

/**
 * Build a citable context block from retrieved private chunks. The same
 * `buildCitation` used by the tutor is reused so a quiz explanation points at
 * the exact source the learner imported.
 */
const buildGrounding = (chunks: RetrievalChunk[]): GroundingBlock => {
  const citations: string[] = [];
  const segments = chunks.map((chunk, index) => {
    const citation = buildCitation(chunk.metadata);
    if (citation && !citations.includes(citation)) citations.push(citation);
    return `[Segment ${index + 1}]${citation ? ` ${citation}` : ''}\n${chunk.content}`;
  });
  return {
    prompt: segments.join('\n\n---\n\n'),
    citations,
  };
};

/** Provenance is decided by the payload contents, never by the caller's intent. */
const sensitivityFor = (chunks: RetrievalChunk[]): 'private' | 'public' =>
  chunks.length > 0 ? 'private' : 'public';

/** Append deterministic source citations to a generated explanation. */
const withCitations = (question: AIQuizQuestion, citations: string[]): AIQuizQuestion => {
  if (citations.length === 0) return question;
  const suffix = `\n\nSources: ${citations.join(' ')}`;
  if (question.explanation.endsWith(suffix)) return question;
  return { ...question, explanation: `${question.explanation}${suffix}` };
};

/**
 * Validates that the AI output matches the strict AIQuizQuestion contract.
 */
export const safeParseQuiz = (raw: string): AIQuizQuestion | null => {
  try {
    // Attempt to extract JSON from markdown if present
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const cleanRaw = jsonMatch ? jsonMatch[0] : raw;
    
    const parsed = JSON.parse(cleanRaw);

    if (
      typeof parsed.question !== 'string' ||
      !Array.isArray(parsed.options) ||
      parsed.options.length !== 4 ||
      typeof parsed.correctIndex !== 'number' ||
      parsed.correctIndex < 0 ||
      parsed.correctIndex > 3 ||
      typeof parsed.explanation !== 'string'
    ) {
      throw new Error('Invalid quiz format');
    }

    return parsed as AIQuizQuestion;
  } catch (err) {
    console.error('[ERROR] [QUIZ PARSE]', err);
    return null;
  }
};

/**
 * Generates a single quiz question using AI.
 *
 * When `grounding.chunks` is non-empty the request carries learner-private
 * content, so the provenance gate forces the local rail (or refuses offline);
 * it can never reach the hosted proxy.
 */
export const generateAIQuiz = async ({
  topicTitle,
  difficulty,
  subjectId,
  grounding,
}: {
  topicTitle: string;
  difficulty: string;
  subjectId: string;
  grounding?: QuizGrounding;
}): Promise<AIQuizQuestion | null> => {
  try {
    const chunks = grounding?.chunks ?? [];
    const grounded = buildGrounding(chunks);
    const systemPrompt = `You are a professional quiz generator specializing in ${subjectId}. Respond ONLY with raw JSON.`;

    const groundingBlock = grounded.prompt
      ? `\nBase the question strictly on this learner-provided context. Do not use outside facts.\nCONTEXT:\n${grounded.prompt}\n`
      : '';

    const prompt = `
Generate ONE multiple-choice question.

Topic: ${topicTitle}
Subject: ${subjectId}
Difficulty: ${difficulty}
${groundingBlock}
Rules:
- 4 options only
- 1 correct answer
- return JSON ONLY
- no markdown or extra text

Format:
{
  "question": "...",
  "options": ["A", "B", "C", "D"],
  "correctIndex": 0,
  "explanation": "..."
}
`;

    console.log('[AI QUIZ] generating question', { topicTitle, difficulty, grounded: chunks.length > 0 });

    const res = await askTutor(systemPrompt, [{ role: 'user', content: prompt }], 'reasoning', {
      contentSensitivity: sensitivityFor(chunks),
    });

    if (!res.success || !res.data) {
      console.error('[ERROR] [AI QUIZ] AI call failed', res.error);
      return null;
    }

    const parsed = safeParseQuiz(res.data);
    return parsed ? withCitations(parsed, grounded.citations) : null;
  } catch (err) {
    console.error('[ERROR] [AI QUIZ]', err);
    return null;
  }
};

/**
 * Batch generate quiz questions using AI.
 *
 * Grounding (and therefore provenance) is derived from the retrieved chunks:
 * any private chunk makes the whole batch local-only.
 */
export const generateAIQuizBatch = async ({
  topicTitle,
  difficulty,
  subjectId,
  count = 5,
  grounding,
}: {
  topicTitle: string;
  difficulty: string;
  subjectId: string;
  count?: number;
  grounding?: QuizGrounding;
}): Promise<AIQuizQuestion[]> => {
  try {
    const chunks = grounding?.chunks ?? [];
    const grounded = buildGrounding(chunks);
    const systemPrompt = `You are a professional quiz generator specializing in ${subjectId}. Respond ONLY with a valid JSON array of objects.`;

    const groundingBlock = grounded.prompt
      ? `\nBase every question strictly on this learner-provided context. Do not use outside facts.\nCONTEXT:\n${grounded.prompt}\n`
      : '';

    const prompt = `
Generate ${count} multiple-choice questions.

Topic: ${topicTitle}
Subject: ${subjectId}
Difficulty: ${difficulty}
${groundingBlock}
Rules:
- Each question must have 4 options
- Only 1 correct answer
- Return JSON array ONLY
- No markdown or extra text

Format:
[
  {
    "question": "...",
    "options": ["A","B","C","D"],
    "correctIndex": 0,
    "explanation": "..."
  }
]
`;

    const res = await askTutor(systemPrompt, [{ role: 'user', content: prompt }], 'reasoning', {
      contentSensitivity: sensitivityFor(chunks),
    });

    if (!res.success || !res.data) {
      console.error('[ERROR] [AI BATCH] AI call failed', res.error);
      return [];
    }

    return safeParseQuizArray(res.data).map((question) => withCitations(question, grounded.citations));
  } catch (err) {
    console.error('[AI BATCH ERROR]', err);
    return [];
  }
};

export const safeParseQuizArray = (raw: string): AIQuizQuestion[] => {
  try {
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    const cleanRaw = jsonMatch ? jsonMatch[0] : raw;
    
    const parsed = JSON.parse(cleanRaw);

    if (!Array.isArray(parsed)) return [];

    return parsed.map((q: unknown) => safeParseQuiz(JSON.stringify(q))).filter(Boolean) as AIQuizQuestion[];
  } catch (err) {
    console.error('[BATCH PARSE ERROR]', err);
    return [];
  }
};

/**
 * Fetches a quiz question from the verified AI path.
 *
 * Returns `null` rather than a deterministic placeholder when generation
 * fails: a fabricated question would produce fake mastery evidence.
 */
export const getQuizQuestion = async (params: {
  topicTitle: string;
  difficulty: string;
  subjectId: string;
}): Promise<AIQuizQuestion | null> => {
  const aiQuiz = await generateAIQuiz(params);

  if (aiQuiz) {
    console.log('[AI QUIZ] Generated successfully');
    return aiQuiz;
  }

  console.warn('[AI QUIZ] No verified question generated; refusing static fallback');
  return null;
};
