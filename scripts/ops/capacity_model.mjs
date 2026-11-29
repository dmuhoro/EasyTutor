#!/usr/bin/env node
/**
 * Fail-closed capacity model for the pilot AI envelope.
 *
 * Reads versioned provenance for the per-user envelope and the recorded provider
 * allowance, computes integer demand, and refuses to pass while the provider
 * tier is unconfirmed (D16) or demand exceeds the recorded allowance. No float
 * arithmetic, no assumed tier, no silent degrade.
 *
 * Usage:
 *   node scripts/ops/capacity_model.mjs --learners 100
 *
 * This command is deliberately NOT in blocking CI: the gate is expected to be
 * RED until the owner signs off a real tier. It is not weakened to go green.
 */
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { computeDemand, evaluateCapacity } from './capacity_math.mjs';

const ROOT = process.cwd();
const CONFIG = resolve(ROOT, 'docs/operations/capacity-provenance.json');

function parseLearners(argv) {
  let learners = null;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--learners') {
      const raw = argv[++index];
      if (raw === undefined || !/^\d+$/.test(raw) || Number(raw) < 1) {
        throw new Error(`invalid --learners value: ${raw ?? '(missing)'}`);
      }
      learners = Number(raw);
      continue;
    }
    const inline = /^--learners=(.*)$/.exec(arg);
    if (inline) {
      if (!/^\d+$/.test(inline[1]) || Number(inline[1]) < 1) {
        throw new Error(`invalid --learners value: ${inline[1]}`);
      }
      learners = Number(inline[1]);
      continue;
    }
    throw new Error(`unknown argument: ${arg}`);
  }
  if (learners === null) {
    throw new Error('--learners is required');
  }
  return learners;
}

let learners;
try {
  learners = parseLearners(process.argv.slice(2));
} catch (error) {
  console.error(`FAIL: ${error?.message ?? error}`);
  process.exit(1);
}

try {
  if (!existsSync(CONFIG)) {
    throw new Error(`capacity provenance missing: ${CONFIG}`);
  }
  const raw = readFileSync(CONFIG, 'utf8');
  const config = JSON.parse(raw);
  if (config?.schemaVersion !== 1) {
    throw new Error('unsupported capacity provenance schema');
  }
  for (const [key, file] of Object.entries(config.sources ?? {})) {
    if (typeof file !== 'string' || !existsSync(resolve(ROOT, file))) {
      throw new Error(`provenance source missing for ${key}: ${file}`);
    }
  }
  if (typeof config.signOff !== 'string' || !existsSync(resolve(ROOT, config.signOff))) {
    throw new Error('D16 sign-off record missing');
  }

  const params = {
    learners,
    callsPerUserDay: config.callsPerUserDay,
    outputTokensPerCall: config.outputTokensPerCall,
    dailyTokens: config.recordedDailyTokens,
  };
  const needed = computeDemand(params);
  const result = evaluateCapacity(params);

  console.log(`Capacity model — learners=${learners}, calls/user/day=${params.callsPerUserDay}, output tokens/call=${params.outputTokensPerCall}`);
  console.log(`Demand = ${learners} × ${params.callsPerUserDay} × ${params.outputTokensPerCall} = ${needed} output tokens/day`);
  console.log(`Recorded allowance = ${result.available} output tokens/day (${config.sources.recordedDailyTokens})`);

  const reasons = [];
  if (config.tierConfirmed !== true) {
    reasons.push('provider tier is not sign-off confirmed (D16 is blocked; docs/evidence/blocked/daniel-D16.md)');
  }
  if (!result.pass) {
    reasons.push(`demand exceeds recorded allowance by ${result.shortfall} output tokens/day`);
  }
  if (reasons.length > 0) {
    console.error(`CAPACITY GATE FAILED — ${reasons.join('; ')}.`);
    process.exitCode = 1;
  } else {
    console.log(`CAPACITY GATE PASS — ${needed} <= ${result.available} output tokens/day.`);
  }
} catch (error) {
  console.error(`FAIL: ${error?.message ?? error}`);
  process.exitCode = 1;
}
