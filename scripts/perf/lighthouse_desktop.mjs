#!/usr/bin/env node
/**
 * Fail-closed Lighthouse gate for the local web export. Desktop keeps the
 * original 80/100 single-run behaviour. Mobile implements the D12 / DEC-03
 * policy: floor 60, median of three runs, fail closed on any missing run.
 * Both presets require BOTH `/` and `/login` to reach the floor. A route below
 * the floor exits non-zero with an explicit reason; a route that cannot be
 * measured also exits non-zero. Nothing is silently dropped.
 *
 * This is a LOCAL measurement on the real built app, not a production/Vercel
 * measurement: deployment protection, CDN behaviour and real network latency
 * are not represented. The mobile gate is intentionally NOT in blocking CI
 * while the recorded baseline is below its floor; the floor is never lowered.
 *
 * Usage:
 *   npm run perf:lighthouse                            # desktop, min 80
 *   npm run perf:lighthouse -- --min-score 100         # adversarial probe
 *   npm run perf:lighthouse -- --preset=mobile         # median of 3, min 60
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import { medianOfThree, resolveFloor } from './lighthouse_math.mjs';

const ROOT = process.cwd();
const PORT = Number(process.env.LIGHTHOUSE_PORT || 4183);
const BASE = `http://127.0.0.1:${PORT}`;
const SERVE = resolve(ROOT, 'node_modules/.bin/serve');
const LH = resolve(ROOT, 'node_modules/.bin/lighthouse');
const ROUTES = ['/', '/login'];
const FLOOR_CONFIG = resolve(ROOT, 'docs/performance/lighthouse-floors.json');

/**
 * Parse explicit, fail-closed options. Unknown or malformed arguments are
 * rejected rather than ignored so a typo can never turn the gate into a
 * measurement-only no-op or a silently weaker preset.
 */
function parseOptions(argv) {
  let preset = 'desktop';
  let explicitMin = null;
  let runs = null;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const presetMatch = /^--preset=(.*)$/.exec(arg);
    const runsMatch = /^--runs=(.*)$/.exec(arg);
    const minMatch = /^--min-score(?:=(.*))?$/.exec(arg);
    if (presetMatch) {
      if (presetMatch[1] !== 'desktop' && presetMatch[1] !== 'mobile') {
        throw new Error(`unknown preset: ${presetMatch[1]}`);
      }
      preset = presetMatch[1];
      continue;
    }
    if (runsMatch) {
      if (!/^\d+$/.test(runsMatch[1]) || Number(runsMatch[1]) < 1) {
        throw new Error(`invalid --runs value: ${runsMatch[1]}`);
      }
      runs = Number(runsMatch[1]);
      continue;
    }
    if (minMatch) {
      const raw = minMatch[1] ?? argv[++index];
      if (raw === undefined || !/^\d+$/.test(raw) || Number(raw) > 100) {
        throw new Error(`invalid --min-score value: ${raw ?? '(missing)'}`);
      }
      explicitMin = Number(raw);
      continue;
    }
    throw new Error(`unknown argument: ${arg}`);
  }
  return { preset, explicitMin, runs };
}

let OPTIONS;
try {
  OPTIONS = parseOptions(process.argv.slice(2));
} catch (error) {
  console.error(`FAIL: ${error?.message ?? error}`);
  process.exit(1);
}

let MIN_SCORE;
let RUNS;
try {
  if (!existsSync(FLOOR_CONFIG)) {
    throw new Error(`floor config missing: ${FLOOR_CONFIG}`);
  }
  const configText = readFileSync(FLOOR_CONFIG, 'utf8');
  const configuredFloor = resolveFloor(configText, OPTIONS.preset);
  const source = JSON.parse(configText)[OPTIONS.preset].source;
  if (!existsSync(resolve(ROOT, source))) {
    throw new Error(`floor provenance file missing: ${source}`);
  }
  MIN_SCORE = OPTIONS.explicitMin ?? configuredFloor;
  RUNS = OPTIONS.preset === 'mobile' ? (OPTIONS.runs ?? 3) : (OPTIONS.runs ?? 1);
  if (OPTIONS.preset === 'mobile' && RUNS !== 3) {
    throw new Error('mobile gate requires exactly 3 runs (median-of-3)');
  }
  if (OPTIONS.preset === 'desktop' && RUNS !== 1) {
    throw new Error('desktop gate keeps its single-run behaviour');
  }
} catch (error) {
  console.error(`FAIL: ${error?.message ?? error}`);
  process.exit(1);
}

if (!existsSync(resolve(ROOT, 'dist/index.html'))) {
  console.error('FAIL: dist/index.html missing — run `npm run build` first.');
  process.exit(1);
}
for (const binary of [SERVE, LH]) {
  if (!existsSync(binary)) {
    console.error(`FAIL: declared tool missing (${binary}) — run npm ci.`);
    process.exit(1);
  }
}

function withTimeout(promise, ms) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error('probe timeout')), ms);
    }),
  ]).finally(() => clearTimeout(timer));
}

const chromePath = process.env.CHROME_PATH || chromium.executablePath();
const tempDir = mkdtempSync(join(tmpdir(), 'easytutor-lighthouse-'));
const server = spawn(SERVE, ['dist', '-p', String(PORT), '--single'], {
  cwd: ROOT,
  stdio: 'ignore',
});

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await withTimeout(fetch(BASE), 1500);
      if (response.status < 500) return;
    } catch {
      // server still starting
    }
    await new Promise((done) => setTimeout(done, 250));
  }
  throw new Error('local static server did not start');
}

const METRICS = [
  ['first-contentful-paint', 'FCP'],
  ['largest-contentful-paint', 'LCP'],
  ['total-blocking-time', 'TBT'],
  ['cumulative-layout-shift', 'CLS'],
];

try {
  await waitForServer();
  const belowMinimum = [];
  const presetLabel = OPTIONS.preset === 'mobile' ? `mobile, median of ${RUNS}` : 'desktop';
  console.log(`Lighthouse gate (local export, preset=${presetLabel}, min=${MIN_SCORE}/100, Chrome=${chromePath.split('/').slice(-1)[0]})`);
  const presetFlags = OPTIONS.preset === 'mobile'
    ? ['--form-factor=mobile', '--screenEmulation.mobile']
    : ['--preset=desktop'];
  for (const route of ROUTES) {
    const scores = [];
    let parts = [];
    for (let run = 0; run < RUNS; run += 1) {
      const reportPath = join(tempDir, `report${route === '/' ? '-root' : '-login'}-${run}.json`);
      const result = spawnSync(LH, [
        `${BASE}${route}`,
        ...presetFlags,
        '--only-categories=performance',
        '--output=json',
        `--output-path=${reportPath}`,
        `--chrome-flags=--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage`,
        '--quiet',
        '--no-enable-error-reporting',
      ], {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: 180000,
        env: { ...process.env, CHROME_PATH: chromePath },
      });
      if (result.status !== 0 || !existsSync(reportPath)) {
        console.error(`FAIL: Lighthouse could not measure ${route} on run ${run + 1}/${RUNS} (exit ${result.status})`);
        console.error(result.stderr?.trim() || result.stdout?.trim() || '');
        process.exitCode = 1;
        break;
      }
      const report = JSON.parse(readFileSync(reportPath, 'utf8'));
      scores.push(Math.round((report.categories?.performance?.score ?? 0) * 100));
      parts = METRICS.map(([id, label]) => `${label}=${report.audits?.[id]?.displayValue ?? 'n/a'}`);
    }
    if (scores.length !== RUNS) {
      console.error(`FAIL: ${route} produced ${scores.length}/${RUNS} runs; refusing to score a partial median.`);
      belowMinimum.push(`${route}=INCOMPLETE`);
      continue;
    }
    const score = RUNS === 1 ? scores[0] : medianOfThree(scores);
    const passed = score >= MIN_SCORE;
    console.log(`${route.padEnd(7)} performance=${score}/100 (runs=${scores.join(',')})  ${passed ? 'PASS' : 'FAIL'} (min ${MIN_SCORE})  ${parts.join('  ')}`);
    if (!passed) {
      // Explicit rejection with a reason: never a silent drop or a soft warning.
      console.error(`FAIL: ${route} scored ${score}/100, below the ${MIN_SCORE}/100 minimum.`);
      belowMinimum.push(`${route}=${score}`);
      process.exitCode = 1;
    }
  }
  if (belowMinimum.length > 0) {
    console.error(`LIGHTHOUSE GATE FAILED — ${belowMinimum.join(', ')} below ${MIN_SCORE}/100.`);
  } else {
    console.log(`LIGHTHOUSE GATE PASS — both routes >= ${MIN_SCORE}/100.`);
  }
} catch (error) {
  console.error(`FAIL: ${error?.message ?? error}`);
  process.exitCode = 1;
} finally {
  server.kill('SIGTERM');
  rmSync(tempDir, { recursive: true, force: true });
}
