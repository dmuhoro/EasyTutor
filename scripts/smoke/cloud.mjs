#!/usr/bin/env node
/**
 * Staging smoke gate. Prints HTTP statuses and timings only — never response
 * bodies, tokens, keys or credential values. All configuration is read from
 * the environment by name. Nothing is written to the repository.
 *
 * Usage:
 *   node scripts/smoke/cloud.mjs --check-config   # fail closed on absent config
 *   node scripts/smoke/cloud.mjs                  # full public-read smoke
 *
 * The exported runSmoke() takes an injectable fetch so a local fixture can
 * exercise red and green controls without any live credential.
 */

const REQUIRED_NAMES = [
  'STAGING_URL',
  'STAGING_SUPABASE_URL',
  'STAGING_SUPABASE_ANON_KEY',
  'STAGING_TEST_EMAIL',
  'STAGING_TEST_PASSWORD',
];

function line(text) {
  process.stdout.write(`[SMOKE] ${text}\n`);
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function checkConfig(env) {
  const missing = REQUIRED_NAMES.filter(
    (name) => !env[name] || String(env[name]).trim() === '',
  );
  assert(missing.length === 0, `missing config names: ${missing.join(', ')}`);

  for (const name of ['STAGING_URL', 'STAGING_SUPABASE_URL']) {
    let parsed;
    try {
      parsed = new URL(String(env[name]));
    } catch {
      throw new Error(`${name} is not a valid URL`);
    }
    assert(parsed.protocol === 'https:', `${name} must use https`);
  }
  line(`config names present=${REQUIRED_NAMES.length}`);
}

async function timed(label, url, options, fetchImpl) {
  const started = Date.now();
  const response = await fetchImpl(url, options);
  line(`${label} status=${response.status} ms=${Date.now() - started}`);
  return response;
}

function headers(anonKey, bearer) {
  return {
    apikey: anonKey,
    Authorization: `Bearer ${bearer ?? anonKey}`,
  };
}

/**
 * Runs the smoke checks against the supplied environment using the supplied
 * fetch implementation. Throws on the first failed check; returns a short
 * status summary on success.
 */
export async function runSmoke(env, fetchImpl = fetch) {
  checkConfig(env);

  const base = String(env.STAGING_SUPABASE_URL).replace(/\/$/, '');
  const anonKey = String(env.STAGING_SUPABASE_ANON_KEY);
  const profiles = `${base}/rest/v1/profiles?select=id&limit=1`;

  // Schema reachability. A 200 means the committed migrations are present and
  // the anon key is accepted. 404 means the schema is missing; 401 means the
  // auth config is wrong. Response bodies are intentionally not read.
  const schema = await timed('schema.profiles', profiles, { headers: headers(anonKey) }, fetchImpl);
  assert(schema.status === 200, `schema.profiles expected 200, got ${schema.status}`);

  // Test-user auth path. The body is parsed only to assert the presence of an
  // access token; the token value is never printed or persisted.
  const signIn = await timed(
    'auth.sign_in',
    `${base}/auth/v1/token?grant_type=password`,
    {
      method: 'POST',
      headers: { ...headers(anonKey), 'content-type': 'application/json' },
      body: JSON.stringify({
        email: String(env.STAGING_TEST_EMAIL),
        password: String(env.STAGING_TEST_PASSWORD),
      }),
    },
    fetchImpl,
  );
  assert(signIn.status === 200, `auth.sign_in expected 200, got ${signIn.status}`);
  const session = await signIn.json();
  assert(
    typeof session?.access_token === 'string' && session.access_token.length > 0,
    'auth.sign_in missing access token',
  );

  // Governed read with the learner's token. This exercises the real auth/RLS
  // boundary; no paid AI rail is called and no learner datum is printed.
  const read = await timed(
    'auth.rls_read',
    profiles,
    { headers: headers(anonKey, session.access_token) },
    fetchImpl,
  );
  assert(read.status === 200, `auth.rls_read expected 200, got ${read.status}`);

  // Staging web reachability. 401/403 is a protected deployment and is
  // reported as such; it is not claimed as a public page.
  const web = await timed('web.root', String(env.STAGING_URL), {}, fetchImpl);
  assert(
    web.status === 200 || web.status === 401 || web.status === 403,
    `web.root unexpected status ${web.status}`,
  );
  line(`web.root ${web.status === 200 ? 'PUBLIC' : 'PROTECTED_OR_REACHABLE'}`);

  line('SMOKE PASS');
  return {
    schema: schema.status,
    auth: signIn.status,
    rlsRead: read.status,
    web: web.status,
  };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  try {
    if (args.has('--check-config')) {
      checkConfig(process.env);
      line('CONFIG PASS');
      return;
    }
    await runSmoke(process.env);
  } catch (error) {
    process.stderr.write(`[SMOKE] FAIL ${error.message}\n`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  await main();
}
