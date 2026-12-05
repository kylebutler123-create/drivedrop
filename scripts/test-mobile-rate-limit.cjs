// No live database, credentials, email or payment calls.
// Optional PostgreSQL integration tests use an isolated PGlite installation:
// npm install --prefix /tmp/moveamotor-rate-limit-tests --no-audit --no-fund @electric-sql/pglite@0.6.1
// PGLITE_MODULE=/tmp/moveamotor-rate-limit-tests/node_modules/@electric-sql/pglite node --test scripts/test-mobile-rate-limit.cjs
const {test, before, after, afterEach} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const swc = require('next/dist/build/swc');
const root = path.resolve(__dirname, '..');
const originalEnv = Object.fromEntries(['MOBILE_APP_ENABLED', 'VERCEL', 'NODE_ENV', 'MOBILE_QA_MODE',
  'MOBILE_QA_DATABASE_PROJECT', 'NEXT_PUBLIC_APP_URL', 'POSTGRES_PRISMA_URL', 'VERCEL_ENV', 'VERCEL_PROJECT_ID'
].map(key => [key, process.env[key]]));
const originalNow = Date.now;
const accepted = {count: 1, retryAfterSeconds: 900};
const user = {id: 'customer', email: 'customer@example.invalid', passwordHash: 'password-hash', role: 'CUSTOMER', accountStatus: 'ACTIVE'};

function harness(query = async () => [accepted], clock = Date) {
  const calls = [];
  const prisma = {
    $queryRaw: async (strings, ...values) => {
      calls.push(['counter', strings, values]);
      return query(strings, ...values);
    },
    user: {findUnique: async () => {calls.push(['user']); return user;}},
  };
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (!path.extname(file)) file += '.ts';
    if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}};
    cache.set(file, module);
    const {code} = swc.transformSync(fs.readFileSync(file, 'utf8'), {
      filename: file, jsc: {parser: {syntax: 'typescript'}, target: 'es2022'}, module: {type: 'commonjs'},
    });
    function localRequire(name) {
      if (name === '@/lib/prisma') return {prisma};
      if (name === 'bcryptjs') return {compare: async () => {calls.push(['password']); return true;}};
      if (name === '@/lib/auth') return {createSession: async () => {calls.push(['session']); return true;}};
      if (name === '@/lib/mobile-auth') return {
        mobileEnabled: () => process.env.MOBILE_APP_ENABLED === 'true',
        mobileUnavailable: () => Response.json({error: 'Unavailable'}, {status: 503}),
        mobileJson: (body, status = 200) => Response.json(body, {status, headers: {'cache-control': 'no-store'}}),
        issueMobileSession: async () => {calls.push(['session']); return {token: 'test-token'};},
      };
      if (name.startsWith('@/')) return load('src/' + name.slice(2));
      if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name));
      return require(name);
    }
    new Function('require', 'module', 'exports', 'Date', code)(localRequire, module, module.exports, clock);
    return module.exports;
  }
  return {calls, load, limiter: () => load('src/lib/mobile-rate-limit.ts'), route: () => load('src/app/api/mobile/login/route.ts')};
}

function request(email = user.email, ip = '192.0.2.1', extraHeaders = {}) {
  return new Request('https://moveamotor.co.uk/api/mobile/login', {
    method: 'POST', headers: {'content-type': 'application/json', 'x-vercel-forwarded-for': ip, 'x-forwarded-for': ip, ...extraHeaders},
    body: JSON.stringify({email, password: 'correct'}),
  });
}

afterEach(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});

test('counter queries contain hashes only; email normalization shares the account bucket', async () => {
  const h = harness();
  await h.limiter().checkMobileAccountLimit(' Customer@Example.Invalid ');
  await h.limiter().checkMobileAccountLimit(user.email);
  process.env.VERCEL = '1';
  await h.limiter().checkMobileIpLimit(request());
  const keys = h.calls.map(call => call[2][0]);
  assert.equal(keys[0], keys[1]);
  assert.notEqual(keys[0], keys[2]);
  for (const key of keys) assert.match(key, /^[a-f0-9]{64}$/);
  assert.doesNotMatch(JSON.stringify(h.calls), /customer@|192\.0\.2\.1|correct/i);
});

test('group sign-ins have bounded capacity for the exact demo pair on the isolated review preview', async () => {
  const host = 'qa.moveamotor.co.uk';
  const project = 'yfgalazccebwspcnprig';
  Object.assign(process.env, {
    MOBILE_QA_MODE: 'true', NEXT_PUBLIC_APP_URL: 'https://' + host, MOBILE_QA_DATABASE_PROJECT: project,
    POSTGRES_PRISMA_URL: 'postgresql://test@db.' + project + '.supabase.co/db',
    VERCEL_ENV: 'preview', VERCEL_PROJECT_ID: 'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK',
  });
  const counts = new Map();
  const limiter = harness(async (_sql, key) => {
    const count = (counts.get(key) ?? 0) + 1;
    counts.set(key, count);
    return [{count, retryAfterSeconds: 900}];
  }).limiter();
  for (const email of [' Customer.A@Example.Invalid ', 'transporter.a@example.invalid']) {
    for (let i = 0; i < 48; i++) assert.ok((await limiter.checkMobileAccountLimit(email)).allowed);
    assert.equal((await limiter.checkMobileAccountLimit(email)).allowed, false);
  }
  for (const email of ['customer.b@example.invalid', 'customer.a@example.com']) {
    for (let i = 0; i < 8; i++) assert.ok((await limiter.checkMobileAccountLimit(email)).allowed);
    assert.equal((await limiter.checkMobileAccountLimit(email)).allowed, false);
  }
  const req = request(user.email, '192.0.2.10', {host});
  for (let i = 0; i < 90; i++) assert.ok((await limiter.checkMobileIpLimit(req)).allowed);
  assert.equal((await limiter.checkMobileIpLimit(req)).allowed, false);
  counts.clear();
  process.env.VERCEL_ENV = 'production';
  for (let i = 0; i < 8; i++) assert.ok((await limiter.checkMobileAccountLimit('customer.a@example.invalid')).allowed);
  assert.equal((await limiter.checkMobileAccountLimit('customer.a@example.invalid')).allowed, false);
  for (let i = 0; i < 30; i++) assert.ok((await limiter.checkMobileIpLimit(req)).allowed);
  assert.equal((await limiter.checkMobileIpLimit(req)).allowed, false);
});

test('Vercel trusted IP wins over spoofed headers and equivalent IPv6 addresses share a key', async () => {
  process.env.VERCEL = '1';
  const h = harness();
  await h.limiter().checkMobileIpLimit(request(user.email, '2001:db8::1', {'x-forwarded-for': '192.0.2.99'}));
  await h.limiter().checkMobileIpLimit(request(user.email, '2001:0db8:0:0:0:0:0:1', {'x-forwarded-for': '192.0.2.100'}));
  assert.equal(h.calls[0][2][0], h.calls[1][2][0]);
});

test('unconfigured production proxy headers cannot manufacture fresh IP buckets', async () => {
  delete process.env.VERCEL;
  process.env.NODE_ENV = 'production';
  const h = harness();
  await h.limiter().checkMobileIpLimit(request(user.email, '192.0.2.1'));
  await h.limiter().checkMobileIpLimit(request(user.email, '192.0.2.2'));
  assert.equal(h.calls[0][2][0], h.calls[1][2][0]);
});

test('disabled login returns 503 before accessing counters or credentials', async () => {
  delete process.env.MOBILE_APP_ENABLED;
  const h = harness(() => {throw new Error('must not query');});
  assert.equal((await h.route().POST(request())).status, 503);
  assert.deepEqual(h.calls, []);
});

test('IP and account blocks return 429 with retry information before checking credentials', async () => {
  process.env.MOBILE_APP_ENABLED = 'true';
  for (const counters of [[{count: 31, retryAfterSeconds: 123}], [accepted, {count: 9, retryAfterSeconds: 123}]]) {
    const expectedQueries = counters.length;
    const h = harness(async () => [counters.shift()]);
    const response = await h.route().POST(request());
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('retry-after'), '123');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(h.calls.length, expectedQueries);
    assert.ok(h.calls.every(call => call[0] === 'counter'));
  }
});

test('either counter failure or malformed database result fails closed with 503', async () => {
  process.env.MOBILE_APP_ENABLED = 'true';
  for (const failAt of [1, 2]) {
    let count = 0;
    const h = harness(async () => {
      if (++count === failAt) throw new Error('database unavailable');
      return [accepted];
    });
    const response = await h.route().POST(request());
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.ok(h.calls.every(call => call[0] === 'counter'));
  }
  for (const result of [[], [{count: 0, retryAfterSeconds: 5}], [{count: 1, retryAfterSeconds: null}]]) {
    const h = harness(async () => result);
    assert.equal((await h.route().POST(request())).status, 503);
    assert.equal(h.calls.length, 1);
  }
});

test('invalid JSON consumes only an IP attempt; accepted login checks both buckets', async () => {
  process.env.MOBILE_APP_ENABLED = 'true';
  const h = harness();
  const invalid = new Request('https://moveamotor.co.uk/api/mobile/login', {method: 'POST', body: '{'});
  assert.equal((await h.route().POST(invalid)).status, 400);
  assert.deepEqual(h.calls.map(call => call[0]), ['counter']);
  h.calls.length = 0;
  assert.equal((await h.route().POST(request())).status, 200);
  assert.deepEqual(h.calls.map(call => call[0]), ['counter', 'counter', 'user', 'password', 'session']);
});

test('website sign-in applies both shared counters and fails closed when storage is unavailable', async () => {
  const route = 'src/app/api/auth/login/route.ts';
  const allowed = harness();
  const ok = await allowed.load(route).POST(request(' Customer@Example.Invalid '));
  assert.equal(ok.status, 200);
  assert.deepEqual(allowed.calls.map(call => call[0]), ['counter', 'counter', 'user', 'password', 'session']);

  for (const counters of [[{count: 31, retryAfterSeconds: 60}], [accepted, {count: 9, retryAfterSeconds: 60}]]) {
    const blocked = harness(async () => [counters.shift()]);
    const response = await blocked.load(route).POST(request());
    assert.equal(response.status, 429);
    assert.equal(response.headers.get('retry-after'), '60');
    assert.ok(blocked.calls.every(call => call[0] === 'counter'));
  }

  const offline = harness(async () => {throw new Error('unavailable');});
  const response = await offline.load(route).POST(request());
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(offline.calls.map(call => call[0]), ['counter']);
});

let db;
const integration = {skip: process.env.PGLITE_MODULE ? false : 'Set PGLITE_MODULE to run actual PostgreSQL migration and counter tests'};
before(async () => {
  if (!process.env.PGLITE_MODULE) return;
  const {PGlite} = require(process.env.PGLITE_MODULE);
  db = await PGlite.create();
  await db.exec('CREATE ROLE anon; CREATE ROLE authenticated;');
  await db.exec(fs.readFileSync(path.join(root, 'prisma/migrations/20261203010000_mobile_login_rate_limits/migration.sql'), 'utf8'));
});
after(async () => {if (db) await db.close();});
const sqlHarness = (clock = Date) => harness(async (strings, ...values) => (await db.sql(strings, ...values)).rows, clock);

test('PostgreSQL migration protects counters from anonymous and authenticated Data API roles', integration, async () => {
  const {rows} = await db.query(`SELECT relrowsecurity FROM pg_class WHERE relname = 'MobileLoginRateLimit'`);
  assert.equal(rows[0].relrowsecurity, true);
  for (const role of ['anon', 'authenticated']) {
    const privileges = await db.query(`SELECT has_table_privilege($1, '"MobileLoginRateLimit"', 'SELECT, INSERT, UPDATE, DELETE') AS allowed`, [role]);
    assert.equal(privileges.rows[0].allowed, false);
  }
});

test('independent workers share atomic account counters under concurrent calls', integration, async () => {
  await db.exec('TRUNCATE "MobileLoginRateLimit"');
  const workers = Array.from({length: 4}, sqlHarness);
  const results = await Promise.all(Array.from({length: 40}, (_, index) => workers[index % workers.length].limiter().checkMobileAccountLimit(user.email)));
  assert.equal(results.filter(result => result.allowed).length, 8);
  for (const result of results) assert.ok(result.retryAfterSeconds >= 1 && result.retryAfterSeconds <= 901);
  const {rows} = await db.query('SELECT * FROM "MobileLoginRateLimit"');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].count, 9);
  assert.match(rows[0].keyHash, /^[a-f0-9]{64}$/);
  assert.doesNotMatch(JSON.stringify(rows), /customer@/);
  // A fresh module instance (cold start) cannot reset the shared counter.
  assert.equal((await sqlHarness().limiter().checkMobileAccountLimit(user.email)).allowed, false);
});

test('ordinary web and native sign-ins consume the same persisted buckets', integration, async () => {
  await db.exec('TRUNCATE "MobileLoginRateLimit"');
  process.env.MOBILE_APP_ENABLED = 'true';
  process.env.VERCEL = '1';
  const web = sqlHarness().load('src/app/api/auth/login/route.ts');
  assert.equal((await web.POST(request(' Customer@Example.Invalid '))).status, 200);
  assert.equal((await sqlHarness().route().POST(request(user.email))).status, 200);
  const rows = await db.query('SELECT "count" FROM "MobileLoginRateLimit"');
  assert.deepEqual(rows.rows.map(row => row.count), [2, 2]);
});

test('database time controls reset and rejected attempts do not extend the window', integration, async () => {
  await db.exec('TRUNCATE "MobileLoginRateLimit"');
  const limiter = sqlHarness().limiter();
  for (let index = 0; index < 8; index++) assert.equal((await limiter.checkMobileAccountLimit(user.email)).allowed, true);
  const before = (await db.query('SELECT "expiresAt" FROM "MobileLoginRateLimit"')).rows[0].expiresAt;
  // Inject skew into the app module only: PGlite itself uses the host JS clock.
  class SkewedDate extends Date {static now() {return originalNow() + 365 * 24 * 60 * 60 * 1000;}}
  assert.equal((await sqlHarness(SkewedDate).limiter().checkMobileAccountLimit(user.email)).allowed, false);
  const after = (await db.query('SELECT "expiresAt" FROM "MobileLoginRateLimit"')).rows[0].expiresAt;
  assert.equal(after.getTime(), before.getTime());
  await db.exec(`UPDATE "MobileLoginRateLimit" SET "expiresAt" = statement_timestamp() - interval '1 second'`);
  assert.equal((await limiter.checkMobileAccountLimit(user.email)).allowed, true);
  assert.equal((await db.query('SELECT "count" FROM "MobileLoginRateLimit"')).rows[0].count, 1);
});

test('changing source IP cannot bypass the account limit; IP allowance is independent', integration, async () => {
  await db.exec('TRUNCATE "MobileLoginRateLimit"');
  process.env.MOBILE_APP_ENABLED = 'true';
  process.env.VERCEL = '1';
  for (let index = 1; index <= 9; index++) {
    const response = await sqlHarness().route().POST(request(user.email, `192.0.2.${index}`));
    assert.equal(response.status, index <= 8 ? 200 : 429);
  }
  assert.equal((await sqlHarness().route().POST(request('other@example.invalid', '192.0.2.9'))).status, 200);
  await db.exec('TRUNCATE "MobileLoginRateLimit"');
  const limiter = sqlHarness().limiter();
  const results = await Promise.all(Array.from({length: 31}, () => limiter.checkMobileIpLimit(request())));
  assert.equal(results.filter(result => result.allowed).length, 30);
  assert.equal((await limiter.checkMobileIpLimit(request(user.email, '192.0.2.2'))).allowed, true);
});

test('cleanup removes at most 100 old rows and retains active and recently expired windows', integration, async () => {
  await db.exec('TRUNCATE "MobileLoginRateLimit"');
  await db.exec(`INSERT INTO "MobileLoginRateLimit" ("keyHash", "count", "expiresAt")
    SELECT lpad(to_hex(i), 64, '0'), 1, statement_timestamp() - interval '2 days' FROM generate_series(1, 250) i;
    INSERT INTO "MobileLoginRateLimit" ("keyHash", "count", "expiresAt") VALUES
    (repeat('a', 64), 1, statement_timestamp() + interval '10 minutes'),
    (repeat('b', 64), 1, statement_timestamp() - interval '10 minutes');`);
  await sqlHarness().limiter().checkMobileAccountLimit(user.email);
  const {rows} = await db.query(`SELECT count(*)::integer AS count FROM "MobileLoginRateLimit"`);
  assert.equal(rows[0].count, 153);
  const retained = await db.query(`SELECT count(*)::integer AS count FROM "MobileLoginRateLimit" WHERE "keyHash" IN (repeat('a', 64), repeat('b', 64))`);
  assert.equal(retained.rows[0].count, 2);
});
