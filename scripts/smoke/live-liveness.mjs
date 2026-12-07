#!/usr/bin/env node
/**
 * Live liveness smoke (Sprint 110, Step 7).
 *
 * Fetches the production origin's app shell, SPA routes, PWA manifest and the
 * hashed entry JS parsed from `index.html`. Every check must answer HTTP
 * 200 with a non-empty body, or the script exits 1 naming the failing URL.
 *
 * Fail-closed and secret-free: only status codes, byte counts and timings
 * are printed — never bodies, tokens or headers.
 *
 * Usage: `node scripts/smoke/live-liveness.mjs [origin]`
 *   default origin: https://easytutor-ten.vercel.app
 */
const origin = (process.argv[2] ?? 'https://easytutor-ten.vercel.app').replace(/\/$/, '');

const TIMEOUT_MS = 30000;
// The hashed entry chunk is ~1.6 MB raw; on a slow link it legitimately
// takes longer than the shell. It still fails closed on non-200/empty.
const ENTRY_TIMEOUT_MS = 120000;

async function get(path, timeoutMs = TIMEOUT_MS) {
  const url = `${origin}${path}`;
  const started = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    const buffer = Buffer.from(await response.arrayBuffer());
    return { url, status: response.status, bytes: buffer.length, ms: Date.now() - started, body: buffer.toString('utf8') };
  } catch (error) {
    return { url, status: 0, bytes: 0, ms: Date.now() - started, error: error instanceof Error ? error.message : String(error) };
  } finally {
    clearTimeout(timer);
  }
}

const failures = [];
// One retry on transport failure only (status 0): the sandbox proxy drops
// large/slow responses intermittently. HTTP answers are never retried.
async function getWithRetry(path, timeoutMs) {
  const first = await get(path, timeoutMs);
  if (first.status === 0) {
    console.log(`RETRY ${first.url}`);
    return get(path, timeoutMs);
  }
  return first;
}
function check(result, { minBytes = 1 } = {}) {
  const ok = result.status === 200 && result.bytes >= minBytes && !result.error;
  console.log(
    `${ok ? 'PASS' : 'FAIL'} ${result.status} ${result.bytes}B ${result.ms}ms ${result.url}${result.error ? ` (${result.error})` : ''}`,
  );
  if (!ok) failures.push(result.url);
  return result;
}

const index = check(await getWithRetry('/'), { minBytes: 500 });
check(await getWithRetry('/login'), { minBytes: 500 });
check(await getWithRetry('/manifest.json'), { minBytes: 10 });

const entryMatch = index.body?.match(/\/_expo\/static\/js\/web\/entry-[a-f0-9]+\.js/);
if (!entryMatch) {
  console.log(`FAIL entry chunk reference missing from index.html ${origin}/`);
  failures.push(`${origin}/ (entry reference)`);
} else {
  check(await getWithRetry(entryMatch[0], ENTRY_TIMEOUT_MS), { minBytes: 1000 });
}

if (failures.length > 0) {
  console.error(`[LIVENESS] FAIL — ${failures.length} failing URL(s):`);
  for (const url of failures) console.error(`  ${url}`);
  process.exit(1);
}
console.log('[LIVENESS] all systems reachable');
