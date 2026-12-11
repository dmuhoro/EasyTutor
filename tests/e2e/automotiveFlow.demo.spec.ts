/**
 * v1.20.0 web verification — Automotive path, persisted quiz, local ingestion.
 *
 * Dev-only test tooling (NOT part of the hermetic `npm test` suite). Runs the
 * REAL exported web build against the REAL local Supabase stack:
 *   - sign-up and session are real (real GoTrue, real PostgREST, real RLS);
 *   - automotive navigation, topic picker and quiz are the real screens;
 *   - `quiz_sessions` / `user_progress` rows are read back from the database;
 *   - a real PDF is extracted in the browser and stored as USER_PRIVATE chunks.
 *
 * Harness honesty:
 *  - The product `isValidSupabaseUrl` guard (https only) is untouched. Because
 *    the local stack is plain HTTP, this spec rewrites ONLY the embedded URL
 *    scheme in the delivered JS bundle and routes those requests to the real
 *    local HTTP stack. All app code under test is the real built artifact.
 *  - The ai-proxy edge function needs a provider key and is not deployed
 *    locally, so the app -> proxy HTTP response is stubbed deterministically.
 *    The real app code still runs (prompt building, parsing, provenance gate).
 *    This is a boundary stub, NOT a claim that Groq was called.
 *  - No key, JWT, token or token-bearing URL is printed or persisted.
 *
 * Run: npm run build && npm run e2e:full
 */
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(__dirname, '../..');
const APP_ORIGIN = process.env.E2E_APP_ORIGIN || 'http://127.0.0.1:3002';
const PDF_FIXTURE = path.join(__dirname, 'fixtures/cooling-system.pdf');

type Json = Record<string, any>;

function readEnvFile(): Record<string, string> {
  const out: Record<string, string> = {};
  const file = path.join(ROOT, '.env.local');
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}

const envFile = readEnvFile();
const SUPABASE_HTTP = (process.env.E2E_SUPABASE_URL || envFile.EXPO_PUBLIC_SUPABASE_URL || '')
  .replace(/\/+$/, '');
const SUPABASE_HTTPS = SUPABASE_HTTP.replace(/^http:/, 'https:');
const ANON = process.env.E2E_SUPABASE_ANON_KEY || envFile.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

/** Deterministic ids must match the app + seed migration lockstep. */
const COURSE_ID = 'UNI-AUTO-ENGINE';
const MODULE_TITLE = 'Cooling Systems';

function serviceJwt(): string {
  const secret = process.env.E2E_JWT_SECRET || (() => {
    const container = process.env.E2E_AUTH_CONTAINER || 'supabase_auth_easytutor';
    const authEnv = execFileSync('docker',
      ['inspect', container, '--format', '{{range .Config.Env}}{{println .}}{{end}}'],
      { encoding: 'utf8' });
    return authEnv.split('\n')
      .find((line) => line.startsWith('GOTRUE_JWT_SECRET='))
      ?.slice('GOTRUE_JWT_SECRET='.length) || '';
  })();
  expect(secret).toBeTruthy();
  const b64 = (o: Json) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const header = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64({ role: 'service_role', iss: 'supabase-demo', aud: 'authenticated',
    iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 });
  return `${header}.${body}.${crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url')}`;
}

const SERVICE = serviceJwt();

async function restGet(pathname: string): Promise<Json[]> {
  const res = await fetch(`${SUPABASE_HTTP}${pathname}`, {
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
  });
  if (!res.ok) throw new Error(`GET ${pathname} -> ${res.status}`);
  return res.json() as Promise<Json[]>;
}

async function restUpsertProfile(body: Json): Promise<Json[]> {
  const res = await fetch(`${SUPABASE_HTTP}/rest/v1/profiles`, {
    method: 'POST',
    headers: {
      apikey: SERVICE,
      Authorization: `Bearer ${SERVICE}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=representation',
    },
    body: JSON.stringify([body]),
  });
  if (!res.ok) throw new Error(`UPSERT profiles -> ${res.status}: ${await res.text()}`);
  return res.json() as Promise<Json[]>;
}

async function restDelete(pathname: string): Promise<void> {
  const res = await fetch(`${SUPABASE_HTTP}${pathname}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
  });
  if (!res.ok) throw new Error(`DELETE ${pathname} -> ${res.status}`);
}

/**
 * Wait until the app's own profile bootstrap has created the row.
 *
 * Test 1 leaves the onboarding screen mounted right after sign-up; the root
 * layout creates a default profile (`onboarding_complete: false`) asynchronously.
 * If this fixture upserts `true` first, that late default write can clobber it
 * and the reload lands back on /onboarding (observed in CI run 48057326809).
 * Waiting for the row first makes the fixture deterministic without changing
 * the assertion under test.
 */
async function restWaitForProfile(id: string, timeoutMs = 15000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const rows = await restGet(`/rest/v1/profiles?id=eq.${id}&select=id`);
    if (rows.length > 0) return;
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  throw new Error(`profile row for ${id} was not created within ${timeoutMs}ms`);
}

/**
 * Clear the transient boot-sync banner if it is present.
 *
 * On a slow runner the app's bounded boot deadline fires before profile sync
 * settles and paints a `z-50` region (`app/_layout.tsx:86-95`, `:356-370`) that
 * can overlay top-of-screen controls (observed in CI run 48058637995). This
 * uses the banner's own Retry affordance — the real recovery path — and then
 * waits for it to disappear. It does not force-click through a blocking layer,
 * so a genuinely stuck banner still fails the test.
 */
async function clearTransientSyncBanner(page: Page): Promise<void> {
  const banner = page.getByRole('region', { name: /Using offline defaults/i }).first();
  if ((await banner.count()) === 0) return;
  if (!(await banner.isVisible().catch(() => false))) return;
  // Click the banner's own Retry affordance (`t('retry')` -> "Retry"), which is
  // the real recovery path; a failed retry re-labels the banner and fails the
  // `toBeHidden` wait rather than being forced through.
  await banner.getByText('Retry', { exact: true }).click();
  await expect(banner).toBeHidden({ timeout: 20000 });
}

const counters = { bundleRewrites: 0, apiCalls: 0, routeFailures: 0, proxyCalls: 0, quizBatches: 0 };

/** Stub ONLY the app -> ai-proxy boundary with deterministic, valid payloads. */
function proxyStub(body: Json): string {
  const systemPrompt = String(body?.systemPrompt ?? '');
  const userPrompt = String(body?.messages?.[0]?.content ?? '');
  const combined = `${systemPrompt}\n${userPrompt}`;

  if (/study roadmap/i.test(combined)) {
    const days = Array.from({ length: 7 }, (_, i) => ({
      day: i + 1,
      title: `Cooling system day ${i + 1}`,
      tasks: ['Inspect coolant level', 'Review thermostat operation', 'Check radiator airflow'],
    }));
    return JSON.stringify({ title: `${MODULE_TITLE} — 7 day plan`, days });
  }

  if (/multiple-choice questions/i.test(combined)) {
    counters.quizBatches += 1;
    const batch = Array.from({ length: 5 }, (_, i) => ({
      question: `Cooling system check ${counters.quizBatches}.${i + 1}: which part transfers heat?`,
      options: ['Alpha', 'Bravo', 'Charlie', 'Delta'],
      correctIndex: 0,
      explanation: 'The radiator transfers heat from the coolant to the air.',
    }));
    return JSON.stringify(batch);
  }

  return 'The cooling system keeps the engine within its operating temperature range.';
}

async function installHarness(page: Page): Promise<void> {
  // (1) Rewrite ONLY the embedded URL scheme in the delivered JS bundle.
  await page.route('**/_expo/static/js/web/*.js', async (route) => {
    const res = await route.fetch();
    let body = await res.text();
    if (body.includes(SUPABASE_HTTP)) {
      body = body.split(SUPABASE_HTTP).join(SUPABASE_HTTPS);
      counters.bundleRewrites++;
    }
    await route.fulfill({ response: res, body });
  });

  // (2) Route the fake HTTPS Supabase origin down to the real local HTTP stack.
  // The ai-proxy edge function has no local deployment, so it is answered by
  // the deterministic boundary stub instead of being forwarded.
  await page.route(`${SUPABASE_HTTPS}/**`, async (route) => {
    counters.apiCalls++;
    const request = route.request();
    const url = request.url();
    if (url.includes('/functions/v1/ai-proxy')) {
      counters.proxyCalls++;
      let payload: Json = {};
      try { payload = (request.postDataJSON() ?? {}) as Json; } catch { /* empty */ }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ content: proxyStub(payload) }),
      });
      return;
    }
    const realUrl = url.replace(/^https:/, 'http:');
    try {
      const res = await route.fetch({ url: realUrl });
      await route.fulfill({ response: res });
    } catch {
      counters.routeFailures++;
      await route.abort('failed').catch(() => undefined);
    }
  });
}

test.describe.serial('v1.20.0 web verification — automotive + persistence', () => {
  let context: BrowserContext;
  let page: Page;
  let profileSyncCompleted = false;
  const email = `v120-auto-${Date.now()}@example.test`;
  const password = 'V120AutoPassw0rd!2026';
  let userId = '';
  let topicId = '';

  test.beforeAll(async ({ browser }) => {
    expect(SUPABASE_HTTP).toContain(':54331'); // easytutor, never votechain 54321
    expect(ANON).toBeTruthy();
    expect(fs.existsSync(PDF_FIXTURE)).toBe(true);
    context = await browser.newContext({
      viewport: { width: 390, height: 736 },
      serviceWorkers: 'block',
    });
    page = await context.newPage();
    page.on('console', (message) => {
      if (message.text() === '[PROFILE] Sync success') profileSyncCompleted = true;
    });
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await installHarness(page);
  });

  test.afterAll(async () => {
    if (page) await page.unrouteAll({ behavior: 'ignoreErrors' });
    if (userId) {
      // quiz_sessions.user_id has no ON DELETE CASCADE on auth.users, so the
      // harness removes its own rows instead of leaving orphans behind.
      for (const pathname of [
        `/rest/v1/quiz_sessions?user_id=eq.${userId}`,
        `/rest/v1/user_progress?user_id=eq.${userId}`,
        `/rest/v1/document_chunks?user_id=eq.${userId}`,
        `/rest/v1/documents?user_id=eq.${userId}`,
      ]) {
        await restDelete(pathname).catch(() => undefined);
      }
      await fetch(`${SUPABASE_HTTP}/auth/v1/admin/users/${encodeURIComponent(userId)}`, {
        method: 'DELETE',
        headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
      }).catch(() => undefined);
    }
    if (context) await context.close();
  });

  test('sign-up creates a real session', async () => {
    await page.goto(`${APP_ORIGIN}/login`);
    await expect(page.locator('input[placeholder="Email Address"]')).toBeVisible();
    await page.getByRole('button', { name: /create account/i }).click();
    await page.locator('input[placeholder="Email Address"]').fill(email);
    await page.locator('input[placeholder="Password"]').fill(password);

    const signup = page.waitForResponse(
      (r) => r.url().includes('/auth/v1/signup') && r.request().method() === 'POST');
    await page.getByText('Sign Up', { exact: true }).last().click();
    const response = await signup;
    expect(response.status()).toBe(200);
    const body = await response.json() as Json;
    expect(body.user?.id).toBeTruthy();
    userId = body.user.id;
    await expect(page).toHaveURL(/\/onboarding/);
    await expect.poll(() => profileSyncCompleted, { timeout: 15000 }).toBe(true);
    expect(counters.bundleRewrites).toBeGreaterThan(0);
  });

  test('automotive school → unit → module picker carries a real topicId', async () => {
    // Onboarding is covered by the coreLoop demo. Here it is a fixture so this
    // spec stays focused on the automotive path and the write it produces.
    // The sign-up test waits for profile bootstrap to finish before this
    // fixture update; row visibility alone does not guarantee that.
    await restWaitForProfile(userId);
    const patched = await restUpsertProfile({
      id: userId,
      email,
      onboarding_complete: true,
      learning_mode: 'university',
    });
    expect(patched.length).toBe(1);
    expect(patched[0].onboarding_complete).toBe(true);
    await page.reload();
    await expect(page).not.toHaveURL(/\/onboarding/);
    // A slow first boot can paint the bounded-sync banner over the header; use
    // its Retry recovery before navigating so no later click is intercepted.
    await clearTransientSyncBanner(page);

    await page.goto(`${APP_ORIGIN}/university`);
    await expect(page.getByText('School of Automotive Engineering', { exact: true })).toBeVisible();
    await page.getByText('School of Automotive Engineering', { exact: true }).click();
    await expect(page).toHaveURL(/\/university\/school-details/);
    await expect(page.getByText('DRAFT · NOT OFFICIAL — NEEDS REVIEW')).toBeVisible();
    await expect(page.getByText('Vehicle Braking System', { exact: true }).first()).toBeVisible();

    // The unit title renders twice (program header + course row); the course
    // row is the one that navigates.
    await page.getByText('Engine', { exact: true }).last().click();
    await expect(page).toHaveURL(/\/university\/UNI-AUTO-ENGINE\/topics/);
    await expect(page.getByText('Cooling Systems', { exact: true })).toBeVisible();

    await page.getByText('Cooling Systems', { exact: true }).click();
    await expect(page).toHaveURL(/\/university\/UNI-AUTO-ENGINE\/roadmap/);
    const url = new URL(page.url());
    topicId = url.searchParams.get('topicId') ?? '';
    expect(topicId).toMatch(/^[0-9a-f-]{36}$/i);
  });

  test('quiz completes and persists against the canonical topic', async () => {
    // The roadmap was generated through the proxy stub; the quiz entry point is
    // the real screen button. Clear a transient boot banner first so the header
    // control is reachable (CI run 48058637995 was blocked by it).
    await clearTransientSyncBanner(page);
    await expect(page.getByText('Exams (Quiz)', { exact: true })).toBeVisible({ timeout: 30000 });
    await page.getByText('Exams (Quiz)', { exact: true }).click();
    await expect(page).toHaveURL(/\/university\/UNI-AUTO-ENGINE\/quiz/);

    for (let question = 1; question <= 15; question++) {
      await expect(page.getByText(`Question ${question} of 15`)).toBeVisible({ timeout: 30000 });
      await page.getByText('Alpha', { exact: true }).click();
      const action = question >= 15 ? 'Finish Quiz' : 'Next Question';
      await page.getByText(action, { exact: true }).click();
    }

    await expect(page.getByText('You answered 15 out of 15 correctly.')).toBeVisible({ timeout: 30000 });

    await expect
      .poll(async () => {
        const rows = await restGet(
          `/rest/v1/quiz_sessions?topic_id=eq.${topicId}&user_id=eq.${userId}&ai_generated=eq.false&select=score,total,subject_id,topic_id,user_id,ai_generated`,
        );
        return rows[0] ?? null;
      }, { timeout: 20000 })
      .toMatchObject({
        score: 15,
        total: 15,
        subject_id: COURSE_ID,
        topic_id: topicId,
        user_id: userId,
        ai_generated: false,
      });

    // The generated question cache is best-effort (getQuizBatch persists with a
    // warn-and-continue on write failure). The critical persisted outcomes are
    // the completion row and user_progress asserted above; cache rows, when
    // present, must be well-formed.
    const cached = await restGet(
      `/rest/v1/quiz_sessions?topic_id=eq.${topicId}&user_id=eq.${userId}&ai_generated=eq.true&select=question_text`,
    );
    expect(cached.every((row) => typeof row.question_text === 'string' && row.question_text.length > 0)).toBe(true);
    if (cached.length === 0) {
      console.warn('[e2e] ai_generated cache rows not persisted (best-effort path); completion+progress were persisted.');
    }

    const progress = await restGet(
      `/rest/v1/user_progress?topic_id=eq.${topicId}&user_id=eq.${userId}&select=topic_id,subject_id,attempts,correct_answers`,
    );
    expect(progress[0]).toMatchObject({ topic_id: topicId, subject_id: COURSE_ID });
    expect(progress[0].attempts).toBeGreaterThanOrEqual(1);
    expect(counters.quizBatches).toBeGreaterThan(0);
  });

  test('web PDF import extracts locally and stores USER_PRIVATE chunks', async () => {
    await page.goto(`${APP_ORIGIN}/library`);
    await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeVisible();
    await page.getByText('Import Notes', { exact: true }).first().click();
    await expect(page.getByText('Import New Material', { exact: true })).toBeVisible();

    await page.getByText('Physics', { exact: true }).click();

    const upload = page.getByText('Upload a local file', { exact: true });
    await expect(upload).toBeVisible({ timeout: 15000 });
    const fileChooser = page.waitForEvent('filechooser', { timeout: 30000 });
    await upload.click({ timeout: 15000 });
    const chooser = await fileChooser;
    await chooser.setFiles(PDF_FIXTURE);

    const textarea = page.locator('textarea').first();
    await expect(textarea).toHaveValue(/radiator transfers heat/i, { timeout: 30000 });
    await expect(page.getByPlaceholder('File name')).toHaveValue('cooling-system');

    await page.getByText('Import', { exact: true }).last().click();
    await expect(page.getByText(/Saved \d+ sections to your private library\./)).toBeVisible({ timeout: 30000 });

    await expect
      .poll(async () => {
        const chunks = await restGet(
          `/rest/v1/document_chunks?select=content,curriculum_scope,taxonomy_scope&curriculum_scope=eq.USER_PRIVATE&user_id=eq.${userId}`,
        );
        return chunks.length;
      }, { timeout: 20000 })
      .toBeGreaterThan(0);

    const chunks = await restGet(
      `/rest/v1/document_chunks?select=content,curriculum_scope,taxonomy_scope&curriculum_scope=eq.USER_PRIVATE&user_id=eq.${userId}`,
    );
    const joined = chunks.map((c) => c.content).join('\n');
    expect(joined).toMatch(/radiator transfers heat/i);
    expect(joined).toMatch(/thermostat regulates coolant flow/i);
    expect(chunks.every((c) => c.curriculum_scope === 'USER_PRIVATE')).toBe(true);
    expect(chunks.every((c) => c.taxonomy_scope === 'hs-physics')).toBe(true);
  });

  test('a boot-sync banner clears through its own Retry recovery', async () => {
    // Regression control for CI run 48058637995: on a slow boot the app paints a
    // `z-50` region (`app/_layout.tsx:356-370`) whose label ends in "Using
    // offline defaults." and which can cover the roadmap header. Force the exact
    // failure, assert the banner is really there, then recover through the same
    // Retry affordance `clearTransientSyncBanner` uses and assert it disappears.
    const profilePattern = `${SUPABASE_HTTPS}/rest/v1/profiles*`;
    await page.route(profilePattern, async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: '{"message":"forced profile failure"}',
      });
    });
    try {
      await page.reload();
      await expect(
        page.getByRole('region', { name: /Using offline defaults/i }).first(),
      ).toBeVisible({ timeout: 30000 });
    } finally {
      await page.unroute(profilePattern);
    }
    await clearTransientSyncBanner(page);
  });
});
