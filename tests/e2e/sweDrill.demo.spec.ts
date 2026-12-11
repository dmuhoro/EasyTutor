/**
 * SWE drill journey — real-stack browser e2e (part of SWE solidification).
 *
 * Dev-only test tooling (NOT part of the hermetic `npm test` suite). Runs the
 * REAL exported web build against the REAL local Supabase stack:
 *   - sign-up and session are real (real GoTo, real PostgREST, real RLS);
 *   - `/swe/drill` is the real lazy drill screen over the real DRAFT pack;
 *   - the answered review is read back from `learning_retention_profiles`.
 *
 * Harness honesty (same contract as automotiveFlow.demo.spec.ts):
 *  - The product `isValidSupabaseUrl` guard (https only) is untouched. The
 *    local stack is plain HTTP, so this spec rewrites ONLY the embedded URL
 *    scheme in the delivered JS bundle and routes those requests to the real
 *    local HTTP stack. All app code under test is the real built artifact.
 *  - The ai-proxy edge function is irrelevant to the drill (no AI call on
 *    this path) and is answered by the deterministic boundary stub.
 *  - No key, JWT, token or token-bearing URL is printed or persisted.
 *
 * Run after `npm run build`: npm run e2e:full
 */
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(__dirname, '../..');
const APP_ORIGIN = process.env.E2E_APP_ORIGIN || 'http://127.0.0.1:3002';

type Json = Record<string, unknown>;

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

/** First pack challenge (recall): tokens must be tapped in this exact order. */
const FIRST_PROMPT = 'Assemble: A function returns a value.';
const FIRST_TOKENS = ['A', 'function', 'returns', 'a', 'value.'];
const FIRST_NOTE = 'A function groups steps under a name; return sends the result back to the caller.';
const SECOND_PROMPT = 'Fill the blank: loop three times.';
const FIRST_LEXEME = 'lex-swe-function-def';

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

async function restDelete(pathname: string): Promise<void> {
  const res = await fetch(`${SUPABASE_HTTP}${pathname}`, {
    method: 'DELETE',
    headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` },
  });
  if (!res.ok) throw new Error(`DELETE ${pathname} -> ${res.status}`);
}

/** Clear the transient boot-sync banner through its own Retry recovery. */
async function clearTransientSyncBanner(page: Page): Promise<void> {
  const banner = page.getByRole('region', { name: /Using offline defaults/i }).first();
  if ((await banner.count()) === 0) return;
  if (!(await banner.isVisible().catch(() => false))) return;
  await banner.getByText('Retry', { exact: true }).click();
  await expect(banner).toBeHidden({ timeout: 20000 });
}

async function installHarness(page: Page): Promise<void> {
  // (1) Rewrite ONLY the embedded URL scheme in the delivered JS bundle.
  await page.route('**/_expo/static/js/web/*.js', async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).split(SUPABASE_HTTP).join(SUPABASE_HTTPS);
    await route.fulfill({ response: res, body });
  });

  // (2) Route the fake HTTPS Supabase origin down to the real local HTTP stack.
  await page.route(`${SUPABASE_HTTPS}/**`, async (route) => {
    const request = route.request();
    const url = request.url();
    if (url.includes('/functions/v1/ai-proxy')) {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ content: 'drill path makes no AI call' }),
      });
      return;
    }
    const realUrl = url.replace(/^https:/, 'http:');
    try {
      const res = await route.fetch({ url: realUrl });
      await route.fulfill({ response: res });
    } catch {
      await route.abort('failed').catch(() => undefined);
    }
  });
}

test.describe.serial('SWE drill journey — governed drill + persistence', () => {
  let context: BrowserContext;
  let page: Page;
  const email = `v120-swe-${Date.now()}@example.test`;
  const password = 'V120SwePassw0rd!2026';
  let userId = '';

  test.beforeAll(async ({ browser }) => {
    expect(SUPABASE_HTTP).toContain(':54331'); // easytutor, never votechain 54321
    expect(ANON).toBeTruthy();
    context = await browser.newContext({
      viewport: { width: 390, height: 736 },
      serviceWorkers: 'block',
    });
    page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await installHarness(page);
  });

  test.afterAll(async () => {
    if (page) await page.unrouteAll({ behavior: 'ignoreErrors' });
    if (userId) {
      await restDelete(
        `/rest/v1/learning_retention_profiles?user_id=eq.${userId}`,
      ).catch(() => undefined);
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
    const signupBody = (await response.json()) as { user?: { id?: string } };
    expect(signupBody.user?.id).toBeTruthy();
    userId = signupBody.user?.id ?? '';
    expect(userId).toBeTruthy();
    await expect(page).toHaveURL(/\/onboarding/);
  });

  test('drill answers the first recall challenge and advances', async () => {
    await expect(page.getByText('Choose your learning path')).toBeVisible();
    await page.getByText('University / College', { exact: true }).click();
    await page.getByText('Get Started', { exact: true }).click();
    await expect(page).toHaveURL(/\/setup-wizard/);

    await page.getByText('Kenya', { exact: true }).click();
    await page.getByText('Continue', { exact: true }).last().click();
    await expect(page.getByText('2 · Your level')).toBeVisible();
    await page.getByText('Continue', { exact: true }).last().click();
    await expect(page.getByText('3 · Curriculum track')).toBeVisible();
    await page.getByText('Custom / Self-Directed', { exact: true }).click();
    await page.getByText('Continue', { exact: true }).last().click();
    await expect(page.getByText('4 · Goal & exam date')).toBeVisible();
    await page.locator('textarea').first().fill('Practice software engineering fundamentals');
    await page.locator('input[placeholder="Select a date"]').fill('2026-12-31');
    await page.getByText('Continue', { exact: true }).last().click();
    await expect(page.getByText('5 · Daily study time')).toBeVisible();
    await page.getByText('Continue', { exact: true }).last().click();
    await expect(page.getByText('6 · Language & data')).toBeVisible();
    await page.getByText('Continue', { exact: true }).last().click();
    await expect(page.getByText('7 · Review')).toBeVisible();
    await page.getByText('Continue', { exact: true }).last().click();
    await expect(page.getByText('Setup complete!')).toBeVisible();
    await page.getByText('Start Learning', { exact: true }).click();
    await expect(page).not.toHaveURL(/\/setup-wizard|\/onboarding/);

    await expect.poll(async () => {
      const rows = await restGet(
        `/rest/v1/profiles?email=eq.${encodeURIComponent(email)}&select=email,learning_mode,onboarding_complete`,
      );
      return rows[0] ?? null;
    }, { timeout: 15000 }).toMatchObject({
      email,
      learning_mode: 'university',
      onboarding_complete: true,
    });

    await page.reload();
    await expect(page).not.toHaveURL(/\/setup-wizard|\/onboarding/);
    await clearTransientSyncBanner(page);

    await page.goto(`${APP_ORIGIN}/swe/drill`);
    await expect(page.getByText("Today's SWE", { exact: true })).toBeVisible({ timeout: 30000 });
    await expect(page.getByText(FIRST_PROMPT, { exact: true })).toBeVisible({ timeout: 30000 });

    for (const token of FIRST_TOKENS) {
      await page.getByRole('button', { name: token, exact: true }).click();
    }
    await page.getByRole('button', { name: 'Check', exact: true }).click();

    await expect(page.getByText('Correct', { exact: true })).toBeVisible({ timeout: 30000 });
    await expect(page.getByText(FIRST_NOTE, { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await expect(page.getByText(SECOND_PROMPT, { exact: true })).toBeVisible({ timeout: 30000 });
  });

  test('drill answer persists to the retention table', async () => {
    await expect
      .poll(async () => {
        const rows = await restGet(
          `/rest/v1/learning_retention_profiles?user_id=eq.${userId}&subtopic_id=eq.${FIRST_LEXEME}&select=subtopic_id,review_count,review_stage,user_id`,
        );
        return rows[0] ?? null;
      }, { timeout: 20000 })
      .toMatchObject({
        subtopic_id: FIRST_LEXEME,
        user_id: userId,
      });
    const rows = await restGet(
      `/rest/v1/learning_retention_profiles?user_id=eq.${userId}&subtopic_id=eq.${FIRST_LEXEME}&select=review_count,review_stage`,
    );
    expect(rows[0].review_count).toBeGreaterThanOrEqual(1);
    expect(rows[0].review_stage).toBeGreaterThanOrEqual(2);
  });
});
