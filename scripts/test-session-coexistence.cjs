// Stateful, isolated regression tests. No live database, email or payment calls.
const {test, afterEach} = require('node:test');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const swc = require('next/dist/build/swc');
const root = path.resolve(__dirname, '..');
const hash = value => createHash('sha256').update(value).digest('hex');
const user = {id: 'customer-a', role: 'CUSTOMER', accountStatus: 'ACTIVE', name: 'Customer', email: 'customer@example.invalid', passwordHash: 'hash', workRestricted: false};
const future = () => new Date(Date.now() + 3600000);
function seeded(id, userId = user.id, age = 0, expiresAt = future()) {
  return {id, userId, tokenHash: hash(id), createdAt: new Date(Date.now() - age), expiresAt};
}
function matches(row, where) {
  return Object.entries(where).every(([key, value]) => {
    if (value && typeof value === 'object' && !(value instanceof Date)) {
      if ('lte' in value) return row[key] <= value.lte;
      if ('lt' in value) return row[key] < value.lt;
      if ('notIn' in value) return !value.notIn.includes(row[key]);
      if ('not' in value) return row[key] !== value.not;
      if ('in' in value) return value.in.includes(row[key]);
    }
    return row[key] === value;
  });
}
function harness(initial = [], options = {}) {
  const rows = initial.map(row => ({...row}));
  const users = new Map([[user.id, {...user}], ['customer-b', {...user, id: 'customer-b'}]]);
  const cookies = new Map();
  const cookieWrites = [];
  const transactionOptions = [];
  let sequence = 0, attempts = 0, conflicts = options.conflicts || 0;
  const reset = {id: 'reset-a', userId: user.id, expiresAt: future(), usedAt: null};
  function client(records) {
    return {
      $queryRaw: async (sql, id, passwordHash) => {
        assert.match(sql.join('?'), /FROM "User"[\s\S]*FOR (?:SHARE|NO KEY UPDATE)/);
        if (sql.join('?').includes('FOR NO KEY UPDATE')) {
          const guard = load('src/lib/mobile-qa-database.ts');
          assert.ok(guard.mobileQaQueryAllowed(undefined, '$queryRaw', {strings: sql, values: [id, passwordHash]}));
        }
        const account = users.get(id);
        return account?.accountStatus === 'ACTIVE' && account.passwordHash === passwordHash ? [{id}] : [];
      },
      session: {
        findMany: async ({where, orderBy, take}) => {
          const result = records.filter(row => matches(row, where));
          result.sort((a, b) => {
            for (const clause of orderBy) {
              const [key, direction] = Object.entries(clause)[0];
              if (a[key] !== b[key]) return (a[key] > b[key] ? 1 : -1) * (direction === 'desc' ? -1 : 1);
            }
            return 0;
          });
          return result.slice(0, take).map(({id}) => ({id}));
        },
        create: async ({data}) => {
          const record = {...data, id: `new-${++sequence}`, createdAt: new Date(Date.now() + sequence)};
          records.push(record); return record;
        },
        deleteMany: async ({where}) => {
          const keep = records.filter(row => !matches(row, where));
          const count = records.length - keep.length;
          records.splice(0, records.length, ...keep); return {count};
        },
        findUnique: async ({where}) => {
          const record = records.find(row => matches(row, where));
          return record ? {...record, user: users.get(record.userId)} : null;
        },
      },
      user: {
        findUnique: async ({where}) => {
          const account = users.get(where.id);
          return account ? {...account} : null;
        },
        update: async ({where, data}) => {
          const {sessions, ...accountWhere} = where;
          const account = users.get(where.id);
          const liveSession = !sessions || records.some(row => row.userId === where.id &&
            row.tokenHash === sessions.some.tokenHash && row.expiresAt > sessions.some.expiresAt.gt);
          if (!account || !matches(account, accountWhere) || !liveSession) {
            throw Object.assign(new Error('No matching account'), {code:'P2025'});
          }
          Object.assign(account, data); return account;
        },
      },
      passwordResetToken: {
        findUnique: async () => ({...reset, user: users.get(reset.userId)}),
        update: async ({data}) => Object.assign(reset, data),
        deleteMany: async () => ({count: 0}),
      },
      transportJob: {count: async () => 0}, booking: {count: async () => 0},
      dispute: {count: async () => 0}, bookingPayment: {count: async () => 0},
    };
  }
  const prisma = client(rows);
  prisma.$transaction = async (operation, settings) => {
    if (Array.isArray(operation)) return Promise.all(operation);
    attempts++; transactionOptions.push(settings);
    options.beforeTransaction?.({users, rows});
    const snapshot = rows.map(row => ({...row}));
    const result = await operation(client(snapshot));
    if (options.failure) throw options.failure;
    if (conflicts-- > 0) throw Object.assign(new Error('Serialization conflict'), {code: 'P2034'});
    rows.splice(0, rows.length, ...snapshot);
    return result;
  };
  const jar = {
    get: name => cookies.has(name) ? {value: cookies.get(name)} : undefined,
    set: (name, value, settings) => {cookies.set(name, value); cookieWrites.push({name, value, settings});},
    delete: name => cookies.delete(name),
  };
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (!path.extname(file)) file += '.ts';
    if (cache.has(file)) return cache.get(file).exports;
    const module = {exports: {}}; cache.set(file, module);
    const {code} = swc.transformSync(fs.readFileSync(file, 'utf8'), {filename: file, jsc: {parser: {syntax: 'typescript'}, target: 'es2022'}, module: {type: 'commonjs'}});
    function localRequire(name) {
      if (name === '@/lib/prisma' || name === './prisma') return {prisma};
      if (name === 'next/headers') return {cookies: async () => jar};
      if (name === 'bcryptjs') return {compare: async password => password === 'correct', hash: async () => 'changed-password-hash'};
      if (name === '@/lib/rate-limit') return {checkRateLimit: () => ({allowed: true})};
      // The cached CLOSE form must be refused before erasure or file cleanup is called.
      if (name === '@/lib/account-deletion' || name === '@/lib/account-erasure-storage') return {};
      if (name === '@/lib/email') return {sendTransactionalEmailSafely: async () => undefined};
      if (name.startsWith('@/')) return load('src/' + name.slice(2));
      if (name.startsWith('.')) return load(path.resolve(path.dirname(file), name));
      return require(name);
    }
    new Function('require', 'module', 'exports', code)(localRequire, module, module.exports);
    return module.exports;
  }
  return {load, rows, cookies, cookieWrites, transactionOptions, users, attempts: () => attempts};
}
afterEach(() => {delete process.env.MOBILE_APP_ENABLED;});

test('website and native logins preserve each other and store only hashed credentials', async () => {
  const h = harness();
  const auth = h.load('src/lib/auth.ts');
  const mobile = h.load('src/lib/mobile-auth.ts');
  await auth.createSession(user.id, user.passwordHash);
  const firstWebsiteToken = h.cookies.get('drivedrop_session');
  const native = await mobile.issueMobileSession(user.id, user.passwordHash);
  await auth.createSession(user.id, user.passwordHash);
  assert.equal(h.rows.length, 3);
  assert.ok(h.rows.some(row => row.tokenHash === hash(firstWebsiteToken)));
  assert.equal((await auth.currentUser()).id, user.id);
  assert.equal((await mobile.mobileSession(native.token)).user.id, user.id);
  assert.ok(h.rows.every(row => /^[a-f0-9]{64}$/.test(row.tokenHash) && !('token' in row)));
  assert.equal(h.cookieWrites[0].settings.httpOnly, true);
  assert.equal(h.cookieWrites[0].settings.sameSite, 'lax');
  assert.ok(Date.parse(native.expiresAt) - Date.now() > 13 * 86400000);
});

test('five-session cap evicts oldest sessions only for the signing-in account, after expired sessions are cleaned', async () => {
  const other = seeded('other-account', 'customer-b');
  const expired = seeded('expired', user.id, 0, new Date(0));
  const existing = Array.from({length: 5}, (_,i) => seeded(`old-${i}`, user.id, (i + 1) * 1000));
  const h = harness([...existing, expired, other]);
  const native = await h.load('src/lib/mobile-auth.ts').issueMobileSession(user.id, user.passwordHash);
  assert.equal(h.rows.filter(row => row.userId === user.id).length, 5);
  assert.equal(h.rows.some(row => row.id === 'old-4'), false);
  assert.equal(h.rows.some(row => row.id === expired.id), false);
  assert.deepEqual(h.rows.find(row => row.id === other.id), other);
  await h.load('src/lib/auth.ts').createSession(user.id, user.passwordHash);
  assert.equal(h.rows.filter(row => row.userId === user.id).length, 5);
  assert.equal(h.rows.some(row => row.id === 'old-3'), false);
  assert.ok(await h.load('src/lib/mobile-auth.ts').mobileSession(native.token));
  assert.ok(h.transactionOptions.every(value => value.isolationLevel === 'Serializable'));
});

test('the shared preview pair keeps a whole cohort signed in and still evicts its oldest session at 64', async t => {
  const project = 'yfgalazccebwspcnprig';
  const config = {
    MOBILE_QA_MODE:'true', NEXT_PUBLIC_APP_URL:'https://qa.moveamotor.co.uk', MOBILE_QA_DATABASE_PROJECT:project,
    POSTGRES_PRISMA_URL:`postgresql://postgres@db.${project}.supabase.co/db`,
    VERCEL_ENV:'preview', VERCEL_PROJECT_ID:'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK',
  };
  for (const [name, value] of Object.entries(config)) {
    const previous = process.env[name];
    t.after(() => {if (previous === undefined) delete process.env[name]; else process.env[name] = previous;});
    process.env[name] = value;
  }
  for (const id of ['qa-customer-a', 'qa-transporter-a']) {
    const h = harness();
    h.users.set(id, {...user, id, role: id.includes('transporter') ? 'TRANSPORTER' : 'CUSTOMER'});
    const mobile = h.load('src/lib/mobile-auth.ts');
    const sessions = [];
    for (let device = 0; device < 64; device++) {
      sessions.push(await mobile.issueMobileSession(id, user.passwordHash));
    }
    for (const session of sessions) assert.equal((await mobile.mobileSession(session.token)).user.id, id);
    await mobile.issueMobileSession(id, user.passwordHash);
    assert.equal(await mobile.mobileSession(sessions[0].token), null);
    assert.equal((await mobile.mobileSession(sessions[1].token)).user.id, id);
    assert.equal(await mobile.issueMobileSession(id, 'outdated'), null);
    assert.equal(h.rows.length, 64);
    assert.ok(h.transactionOptions.every(value => value.isolationLevel === 'ReadCommitted'));
  }
  for (const [id, environment] of [['qa-customer-b','preview'], ['qa-customer-a','production']]) {
    process.env.VERCEL_ENV = environment;
    const h = harness();
    h.users.set(id, {...user, id});
    const mobile = h.load('src/lib/mobile-auth.ts');
    for (let device = 0; device < 6; device++) await mobile.issueMobileSession(id, user.passwordHash);
    assert.equal(h.rows.length, 5);
    assert.ok(h.transactionOptions.every(value => value.isolationLevel === 'Serializable'));
  }
});

test('serialization conflicts retry atomically and never duplicate sessions or leave partial eviction', async () => {
  const initial = Array.from({length: 5}, (_,i) => seeded(`old-${i}`, user.id, (i + 1) * 1000));
  const h = harness(initial, {conflicts: 2});
  await h.load('src/lib/auth.ts').createSession(user.id, user.passwordHash);
  assert.equal(h.attempts(), 3);
  assert.equal(h.rows.length, 5);
  assert.equal(h.rows.filter(row => row.id.startsWith('new-')).length, 1);
  assert.equal(h.cookieWrites.length, 1);
  const exhausted = harness(initial, {conflicts: 3});
  await assert.rejects(exhausted.load('src/lib/auth.ts').createSession(user.id, user.passwordHash), {code: 'P2034'});
  assert.equal(exhausted.attempts(), 3);
  assert.deepEqual(exhausted.rows, initial);
  assert.equal(exhausted.cookieWrites.length, 0);
  const failed = harness(initial, {failure: Object.assign(new Error('Database unavailable'), {code: 'P1001'})});
  await assert.rejects(failed.load('src/lib/mobile-auth.ts').issueMobileSession(user.id, user.passwordHash), {code: 'P1001'});
  assert.equal(failed.attempts(), 1);
  assert.deepEqual(failed.rows, initial);
});

test('expired and revoked sessions fail authentication; each logout preserves other sessions', async () => {
  process.env.MOBILE_APP_ENABLED = 'true';
  const h = harness();
  const auth = h.load('src/lib/auth.ts');
  const mobile = h.load('src/lib/mobile-auth.ts');
  await auth.createSession(user.id, user.passwordHash);
  const firstNative = await mobile.issueMobileSession(user.id, user.passwordHash);
  const secondNative = await mobile.issueMobileSession(user.id, user.passwordHash);
  await auth.clearSession();
  assert.equal(await auth.currentUser(), null);
  assert.ok(await mobile.mobileSession(firstNative.token));
  await h.load('src/app/api/mobile/logout/route.ts').POST(new Request('https://moveamotor.co.uk/api/mobile/logout', {method: 'POST', headers: {authorization: `Bearer ${firstNative.token}`}}));
  assert.equal(await mobile.mobileSession(firstNative.token), null);
  assert.ok(await mobile.mobileSession(secondNative.token));
  h.rows.find(row => row.tokenHash === hash(secondNative.token)).expiresAt = new Date(0);
  assert.equal(await mobile.mobileSession(secondNative.token), null);
  h.cookies.set('drivedrop_session', secondNative.token);
  assert.equal(await auth.currentUser(), null);
});

test('session issuance rechecks the credential and active identity on both login paths', async () => {
  const h = harness();
  const auth = h.load('src/lib/auth.ts');
  const mobile = h.load('src/lib/mobile-auth.ts');
  await auth.createSession(user.id, user.passwordHash);
  const native = await mobile.issueMobileSession(user.id, user.passwordHash);
  const existing = h.rows.map(row => ({...row}));
  h.users.get(user.id).passwordHash = 'changed';
  assert.equal(await auth.createSession(user.id, user.passwordHash), false);
  assert.equal(await mobile.issueMobileSession(user.id, user.passwordHash), null);
  for (const status of ['SUSPENDED', 'DELETED', 'missing']) {
    if (status === 'missing') h.users.delete(user.id);
    else h.users.get(user.id).accountStatus = status;
    assert.equal(await auth.createSession(user.id, 'changed'), false);
    assert.equal(await mobile.issueMobileSession(user.id, 'changed'), null);
    assert.equal(await auth.currentUser(), null);
    assert.equal(await mobile.mobileSession(native.token), null);
  }
  assert.equal(h.cookieWrites.length, 1);
  assert.deepEqual(h.rows, existing);
});

test('password reset still revokes every website and native session for that user only', async () => {
  const other = seeded('other-account', 'customer-b');
  const h = harness([other]);
  await h.load('src/lib/auth.ts').createSession(user.id, user.passwordHash);
  const native = await h.load('src/lib/mobile-auth.ts').issueMobileSession(user.id, user.passwordHash);
  const response = await h.load('src/app/api/auth/password-reset/route.ts').PATCH(new Request('https://moveamotor.co.uk/api/auth/password-reset', {method: 'PATCH', body: JSON.stringify({token: 'reset-token-'.repeat(4), password: 'new-correct-password'})}));
  assert.equal(response.status, 200);
  assert.deepEqual(h.rows, [other]);
  assert.equal(await h.load('src/lib/auth.ts').currentUser(), null);
  assert.equal(await h.load('src/lib/mobile-auth.ts').mobileSession(native.token), null);
});

test('cached deactivation confirmation cannot erase an account or revoke existing sessions', async () => {
  const h = harness();
  await h.load('src/lib/auth.ts').createSession(user.id, user.passwordHash);
  const native = await h.load('src/lib/mobile-auth.ts').issueMobileSession(user.id, user.passwordHash);
  const response = await h.load('src/app/api/account/close/route.ts').POST(new Request('https://moveamotor.co.uk/api/account/close', {method: 'POST', body: JSON.stringify({password: 'correct', confirmation: 'CLOSE'})}));
  assert.equal(response.status, 400);
  assert.equal(h.users.get(user.id).accountStatus, 'ACTIVE');
  assert.ok(await h.load('src/lib/auth.ts').currentUser());
  assert.ok(await h.load('src/lib/mobile-auth.ts').mobileSession(native.token));
});

for (const currentKind of ['website', 'native web flow']) {
  test(`password change preserves the current ${currentKind} session and revokes all other user sessions`, async () => {
    const other = seeded('other-account', 'customer-b');
    const h = harness([other]);
    const auth = h.load('src/lib/auth.ts');
    const mobile = h.load('src/lib/mobile-auth.ts');
    await auth.createSession(user.id, user.passwordHash);
    const oldWebsite = h.cookies.get('drivedrop_session');
    await auth.createSession(user.id, user.passwordHash);
    const currentWebsite = h.cookies.get('drivedrop_session');
    const firstNative = await mobile.issueMobileSession(user.id, user.passwordHash);
    const secondNative = await mobile.issueMobileSession(user.id, user.passwordHash);
    const currentToken = currentKind === 'website' ? currentWebsite : secondNative.token;
    h.cookies.set('drivedrop_session', currentToken);
    const beforeAttempts = h.attempts();
    const response = await h.load('src/app/api/account/password/route.ts').PUT(new Request('https://moveamotor.co.uk/api/account/password', {
      method: 'PUT', body: JSON.stringify({currentPassword: 'correct', newPassword: 'changed-password', confirmPassword: 'changed-password'}),
    }));
    assert.equal(response.status, 200);
    assert.equal(h.attempts(), beforeAttempts + 1);
    assert.equal(h.users.get(user.id).passwordHash, 'changed-password-hash');
    assert.deepEqual(h.rows.filter(row => row.userId === 'customer-b'), [other]);
    assert.equal(h.rows.filter(row => row.userId === user.id).length, 1);
    assert.ok(h.rows.some(row => row.tokenHash === hash(currentToken)));
    assert.equal(h.rows.some(row => row.tokenHash === hash(oldWebsite)), false);
    assert.equal(await mobile.mobileSession(firstNative.token), null);
    assert.equal((await auth.currentUser()).id, user.id);
    assert.equal(h.cookies.get('drivedrop_session'), currentToken);
    if (currentKind === 'native web flow') assert.equal((await mobile.mobileSession(currentToken)).user.id, user.id);
    else assert.equal(await mobile.mobileSession(secondNative.token), null);
  });
}

test('a signed-in password change cannot write after its session or verified password changes', async () => {
  for (const changed of ['session', 'password']) {
    let changePending = false;
    const h = harness([], {beforeTransaction: ({users, rows}) => {
      if (!changePending) return;
      if (changed === 'session') rows.splice(0);
      else users.get(user.id).passwordHash = 'newer-password-hash';
    }});
    await h.load('src/lib/auth.ts').createSession(user.id, user.passwordHash);
    changePending = true;
    const response = await h.load('src/app/api/account/password/route.ts').PUT(new Request('https://example.test/api/account/password', {
      method: 'PUT', body: JSON.stringify({currentPassword:'correct', newPassword:'changed-password', confirmPassword:'changed-password'}),
    }));
    assert.equal(response.status, 409);
    assert.equal(h.users.get(user.id).passwordHash, changed === 'session' ? user.passwordHash : 'newer-password-hash');
  }
});

test('rejected password changes leave the password and all sessions intact', async () => {
  const h = harness([seeded('other-account', 'customer-b')]);
  await h.load('src/lib/auth.ts').createSession(user.id, user.passwordHash);
  await h.load('src/lib/mobile-auth.ts').issueMobileSession(user.id, user.passwordHash);
  const before = h.rows.map(row => ({...row}));
  const beforeAttempts = h.attempts();
  const route = h.load('src/app/api/account/password/route.ts');
  for (const body of [
    {currentPassword: 'wrong', newPassword: 'changed-password', confirmPassword: 'changed-password'},
    {currentPassword: 'correct', newPassword: 'changed-password', confirmPassword: 'different-password'},
    {currentPassword: 'correct', newPassword: 'short', confirmPassword: 'short'},
  ]) {
    const response = await route.PUT(new Request('https://moveamotor.co.uk/api/account/password', {method: 'PUT', body: JSON.stringify(body)}));
    assert.equal(response.status, 400);
    assert.deepEqual(h.rows, before);
    assert.equal(h.users.get(user.id).passwordHash, 'hash');
    assert.equal(h.attempts(), beforeAttempts);
  }
  h.cookies.clear();
  const response = await route.PUT(new Request('https://moveamotor.co.uk/api/account/password', {method: 'PUT', body: '{}'}));
  assert.equal(response.status, 401);
  assert.deepEqual(h.rows, before);
});
