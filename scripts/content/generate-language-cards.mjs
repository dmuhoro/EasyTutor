#!/usr/bin/env node
/**
 * Pinned-parameter, staged German card generator (ADR-012).
 *
 * Model text is not byte-reproducible; ids, seed, validation and --verify are.
 * This script NEVER imports a browser runtime module and NEVER writes into
 * `src/domain/language/packs/`. It emits a candidate pack under docs/evidence
 * for human review. Promotion is a separate owner-gated change.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MODEL = 'gemma2:2b';
const MODEL_DIGEST = '8ccf136fdd5298f3ffe2d69862750ea7fb56555fa4d5b18c04e3fa4d82ee09d7';
const TEMPERATURE = 0;
const BASE_SEED = 7000;
const FALLBACK_SEED = 17000; // bounded, documented retry seed; never a silent accept
const BATCH_SIZE = 5;
const OLLAMA_URL = 'http://127.0.0.1:11434/api/generate';
const VERIFY_MODE = process.argv.includes('--verify');

const ROOT = path.resolve(__dirname, '..', '..');
const SEED_FILE = path.join(ROOT, 'scripts', 'content', 'german-card-seed.json');
const OUTPUT_FILE = path.join(ROOT, 'docs', 'evidence', 'S101-A-german-candidate.json');

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    cards: {
      type: 'array',
      items: {
        type: 'object',
        properties: { de: { type: 'string' }, note: { type: 'string' } },
        required: ['de', 'note'],
      },
    },
  },
  required: ['cards'],
};

const DISTRACTOR_POOL = [
  'Hallo', 'Nacht', 'Werkzeug', 'Motor', 'Batterie', 'Hammer',
  'Schraube', 'Öl', 'Rad', 'Lampe', 'Kabel', 'Sicherung',
];

function slugify(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function deterministicId(ordinal, level) {
  return `degen-${level.toLowerCase()}-${String(ordinal).padStart(3, '0')}`;
}

function deterministicLexemeId(concept, ordinal) {
  return `lex-degen-${slugify(concept)}-${String(ordinal).padStart(3, '0')}`;
}

function distractorsFor(tokens) {
  const used = new Set(tokens.map((token) => token.toLowerCase()));
  return DISTRACTOR_POOL.filter((word) => !used.has(word.toLowerCase())).slice(0, 3);
}

async function requestBatch(items, batchIndex, seedBase) {
  const concepts = items.map((item) => item.concept);
  const prompt = [
    'You are preparing beginner-to-intermediate German workshop vocabulary for human review.',
    `Return exactly ${items.length} cards in the given order, in the structured JSON shape.`,
    'Each card: "de" is the German translation of the English concept; "note" is a short grammar note in English.',
    'Do not translate the grammar note into German. No prose outside the JSON.',
    `Concepts (level ${items[0].cefr}):`,
    ...concepts.map((concept, index) => `${index + 1}. ${concept}`),
  ].join('\n');

  let response;
  try {
    response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        prompt,
        format: RESPONSE_SCHEMA,
        stream: false,
        options: { temperature: TEMPERATURE, seed: seedBase + batchIndex, num_predict: 1400 },
      }),
    });
  } catch (error) {
    throw new Error(`batch ${batchIndex}: Ollama request failed: ${error.message}`, { cause: error });
  }
  if (!response.ok) {
    throw new Error(`batch ${batchIndex}: Ollama HTTP ${response.status}`);
  }
  const payload = await response.json();
  if (typeof payload.response !== 'string') {
    throw new Error(`batch ${batchIndex}: missing response string`);
  }
  let parsed;
  try {
    parsed = JSON.parse(payload.response);
  } catch {
    throw new Error(`batch ${batchIndex}: response was not valid JSON`);
  }
  if (!parsed || !Array.isArray(parsed.cards) || parsed.cards.length !== items.length) {
    throw new Error(`batch ${batchIndex}: expected ${items.length} cards, got ${Array.isArray(parsed.cards) ? parsed.cards.length : 'none'}`);
  }
  return parsed.cards.map((card, index) => {
    if (typeof card.de !== 'string' || card.de.trim().length === 0) {
      throw new Error(`batch ${batchIndex}: card ${index} has empty de`);
    }
    if (typeof card.note !== 'string' || card.note.trim().length === 0) {
      throw new Error(`batch ${batchIndex}: card ${index} has empty note`);
    }
    const de = card.de.trim();
    if (de.split(/\s+/).filter(Boolean).length < 2) {
      throw new Error(`batch ${batchIndex}: card ${index} has fewer than 2 German tokens`);
    }
    return { de, note: card.note.trim() };
  });
}

/** Checks that are fully reproducible and need no model call. */
function assertCandidateShape(candidate) {
  if (candidate.source_status !== 'COMMUNITY') {
    throw new Error('staged candidate must be COMMUNITY');
  }
  if (!String(candidate.provenance).includes('UNREVIEWED')) {
    throw new Error('provenance must mark the candidate UNREVIEWED');
  }
  if (!String(candidate.provenance).includes(MODEL_DIGEST)) {
    throw new Error('provenance must pin the exact model digest');
  }
  const ids = candidate.units.flatMap((unit) => unit.challenges.map((challenge) => challenge.id));
  if (ids.length !== 120 || new Set(ids).size !== ids.length) {
    throw new Error('candidate ids are not exactly 120 unique values');
  }
  const lexemes = candidate.units.flatMap((unit) => unit.challenges.map((challenge) => challenge.lexemeId));
  if (new Set(lexemes).size !== lexemes.length) {
    throw new Error('candidate lexeme ids are not unique');
  }
  return ids.length;
}

async function main() {
  if (VERIFY_MODE) {
    const staged = JSON.parse(fs.readFileSync(OUTPUT_FILE, 'utf8'));
    const count = assertCandidateShape(staged);
    process.stdout.write(`verified staged candidate: ${count} challenges, COMMUNITY/UNREVIEWED, digest pinned\n`);
    return;
  }

  const seed = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  if (seed.length !== 120) {
    throw new Error(`seed must contain exactly 120 concepts, got ${seed.length}`);
  }

  const byOrdinal = [];
  const fallbackBatches = [];
  for (let start = 0; start < seed.length; start += BATCH_SIZE) {
    const items = seed.slice(start, start + BATCH_SIZE);
    const batchIndex = start / BATCH_SIZE;
    let cards;
    let usedFallback = false;
    try {
      cards = await requestBatch(items, batchIndex, BASE_SEED);
    } catch (firstError) {
      process.stdout.write(`batch ${batchIndex + 1}: primary seed rejected (${firstError.message}); retrying bounded fallback\n`);
      cards = await requestBatch(items, batchIndex, FALLBACK_SEED);
      usedFallback = true;
    }
    if (usedFallback) fallbackBatches.push(batchIndex + 1);
    items.forEach((item, offset) => {
      byOrdinal.push({ item, generated: cards[offset], ordinal: start + offset + 1 });
    });
    process.stdout.write(`batch ${batchIndex + 1}/${Math.ceil(seed.length / BATCH_SIZE)} ok${usedFallback ? ' (fallback seed)' : ''}\n`);
  }

  const levels = ['A1', 'A2', 'B1'];
  const units = levels.map((level) => {
    const rows = byOrdinal.filter((row) => row.item.cefr === level);
    return {
      unitId: `sd-german:degen-${level.toLowerCase()}`,
      title: `${level} — generated candidate (unreviewed)`,
      cefrLevel: level,
      challenges: rows.map((row) => {
        const tokens = row.generated.de.split(/\s+/).filter(Boolean);
        if (tokens.length < 2) {
          throw new Error(`ordinal ${row.ordinal}: German output has fewer than 2 tokens`);
        }
        return {
          id: deterministicId(row.ordinal, level),
          lexemeId: deterministicLexemeId(row.item.concept, row.ordinal),
          cefrLevel: level,
          topicTag: row.item.topic,
          type: 'word_bank',
          promptEn: `Assemble: ${row.item.concept}`,
          targetTokens: tokens,
          distractorTokens: distractorsFor(tokens),
          ttsTextDe: row.generated.de,
          grammarNote: row.generated.note,
        };
      }),
    };
  });

  const candidate = {
    packId: 'de-kfz-generated-candidate',
    title: 'Deutsch für Kfz-Mechatronik — generated candidate (UNREVIEWED)',
    targetLanguage: 'de',
    subjectId: 'sd-german',
    source_status: 'COMMUNITY',
    version: '0.1.0',
    provenance: [
      `STAGED CANDIDATE — UNREVIEWED — NOT IMPORTED BY THE SHIPPED DRILL.`,
      `Generated ${new Date().toISOString()} by local Ollama model ${MODEL} digest ${MODEL_DIGEST},`,
      `temperature ${TEMPERATURE}, base seed ${BASE_SEED}, fallback seed ${FALLBACK_SEED} for batches [${fallbackBatches.join(',') || 'none'}],`,
      `schema-constrained batches of ${BATCH_SIZE}; single-token output is rejected, never accepted.`,
      `MODEL OUTPUT IS NOT BYTE-REPRODUCIBLE: this run is pinned by its timestamp and parameters;`,
      `only ids, seed, validation and --verify checks are deterministic. This is a review snapshot, not generated truth.`,
      `Self-authored English seed concepts; no DW, Goethe, telc or KICD material copied or implied.`,
      `Human review by Daniel is required before any promotion; no OFFICIAL claim is made.`,
    ].join(' '),
    units,
  };

  // Fail-closed local checks before writing. The authoritative Zod check lives in the test.
  const count = assertCandidateShape(candidate);

  fs.mkdirSync(path.dirname(OUTPUT_FILE), { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, `${JSON.stringify(candidate, null, 2)}\n`, 'utf8');
  process.stdout.write(`wrote ${OUTPUT_FILE} (${count} challenges)\n`);
}

main().catch((error) => {
  process.stderr.write(`generate-language-cards: ${error.message}\n`);
  process.exitCode = 1;
});
