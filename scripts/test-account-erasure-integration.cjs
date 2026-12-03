// Run after npm run build, with ERASURE_TEST_POSTGRES_URL pointing to a local
// PostgreSQL maintenance database. Creates and drops its own isolated database.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {spawn, execFileSync} = require('node:child_process');
const {once} = require('node:events');
const {mkdtempSync, symlinkSync, copyFileSync, readFileSync, rmSync} = require('node:fs');
const {tmpdir} = require('node:os');
const path = require('node:path');
const {randomBytes, randomUUID} = require('node:crypto');
const {createServer} = require('node:http');
const {setTimeout: delay} = require('node:timers/promises');
const {PrismaClient} = require('@prisma/client');
const bcrypt = require('bcryptjs');

const root = path.resolve(__dirname, '..');
const maintenanceUrl = process.env.ERASURE_TEST_POSTGRES_URL;
const client = url => new PrismaClient({datasources: {db: {url: String(url)}}});

async function startApp(cwd, env) {
  const next = require.resolve('next/dist/bin/next');
  const server = spawn(process.execPath, [next, 'start', '-H', '127.0.0.1', '-p', '0'], {
    cwd, env, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  server.stderr.on('data', data => {output += data});
  server.stdout.on('data', data => {output += data});
  try {
    for (let i = 0; i < 100; i++) {
      const address = output.match(/http:\/\/(?:localhost|127\.0\.0\.1):(\d+)/);
      assert.equal(server.exitCode, null, 'The built app exited during startup.');
      if (address && Number(address[1]) > 0) {
        const url = 'http://localhost:' + address[1];
        try { if ((await fetch(url + '/api/me')).status === 401) return {server, url}; } catch {}
      }
      await delay(100);
    }
    throw new Error('Local app did not start. Build it with npm run build before running this test.');
  } catch (error) {
    server.kill();
    throw error;
  }
}

async function request(url, pathname, {cookie, token, payload} = {}) {
  const res = await fetch(url + pathname, {
    method: payload ? 'POST' : 'GET', redirect: 'manual',
    headers: {'content-type': 'application/json', origin: url, ...(cookie && {cookie}), ...(token && {authorization: 'Bearer ' + token})},
    body: payload ? JSON.stringify(payload) : undefined,
  });
  return {status: res.status, body: await res.json(), cookie: res.headers.getSetCookie()[0]?.split(';')[0]};
}

test('deletion erases personal data and all sessions while preserving the counterparty and settled accounts', {
  skip: !maintenanceUrl && 'Set ERASURE_TEST_POSTGRES_URL to a disposable local PostgreSQL server.',
  timeout: 90000,
}, async t => {
  const adminUrl = new URL(maintenanceUrl);
  assert.ok(['postgresql:', 'postgres:'].includes(adminUrl.protocol));
  assert.ok(['127.0.0.1', '[::1]', 'localhost'].includes(adminUrl.hostname) && !adminUrl.search,
    'Supply a loopback PostgreSQL URL without connection overrides.');
  const admin = client(adminUrl);
  const database = 'mam_erasure_test_' + randomBytes(10).toString('hex');
  await admin.$executeRawUnsafe('CREATE DATABASE "' + database + '"');
  const url = new URL(adminUrl);
  url.pathname = '/' + database;
  const db = client(url);
  const dir = mkdtempSync(path.join(tmpdir(), 'mam-erasure-test-'));
  const apps = [];
  let storage;
  t.after(async () => {
    try {
      for (const app of apps) {
        if (app.server.exitCode === null) {
          const stopped = once(app.server, 'exit');
          app.server.kill();
          await stopped;
        }
      }
      if (storage) await new Promise(resolve => storage.close(resolve));
      await db.$disconnect();
      await admin.$executeRawUnsafe('DROP DATABASE "' + database + '" WITH (FORCE)');
    } finally { await admin.$disconnect(); rmSync(dir, {force: true, recursive: true}); }
  });
  const env = {
    PATH: process.env.PATH, HOME: dir, LANG: 'C.UTF-8', NODE_ENV: 'production',
    POSTGRES_PRISMA_URL: url.toString(), TRANSACTIONAL_EMAILS_ENABLED: 'false',
    MOBILE_APP_ENABLED: 'true', NEXT_TELEMETRY_DISABLED: '1', NO_PROXY: '127.0.0.1,localhost', CRON_SECRET: randomUUID(),
  };
  // Include runtime tables outside Prisma and exercise the additive storage
  // migration against the previous schema, as on an existing installation.
  const prisma = require.resolve('prisma/build/index.js');
  function applySql(sql) {
    execFileSync(process.execPath, [prisma, 'db', 'execute', '--stdin', '--schema', path.join(root, 'prisma/schema.prisma')],
      {cwd: dir, env, input: sql, stdio: ['pipe', 'pipe', 'pipe']});
  }
  const baseline = readFileSync(path.join(root, 'scripts/qa-mobile/baseline.sql'), 'utf8');
  applySql(baseline.replaceAll('__QA_PROJECT_REF__', 'localerasureregressx'));
  const [catalogue] = await db.$queryRaw`SELECT to_regclass('public."AccountErasureStorage"') IS NOT NULL AS present`;
  if (!catalogue.present) {
    const migration = path.join(root, 'prisma/migrations/20261203051000_account_erasure_storage/migration.sql');
    applySql(readFileSync(migration, 'utf8'));
  }
  applySql('CREATE SCHEMA storage; CREATE TABLE storage.objects (bucket_id text, name text, PRIMARY KEY (bucket_id,name));');
  let storageAvailable = false;
  let failedRemoval = false;
  storage = createServer(async (req, res) => {
    // Model the Storage HTTP API updating its catalogue after a successful
    // removal. An unavailable provider must leave a retriable deletion receipt.
    try {
      const prefix = '/storage/v1/object/';
      if (req.method !== 'DELETE' || !req.url.startsWith(prefix)) {
        res.writeHead(404).end(); return;
      }
      if (!storageAvailable) {
        failedRemoval = true;
        res.writeHead(503).end(); return;
      }
      let body = '';
      for await (const chunk of req) body += chunk;
      const bucket = decodeURIComponent(req.url.slice(prefix.length));
      for (const name of JSON.parse(body).prefixes) {
        await db.$executeRaw`DELETE FROM storage.objects WHERE bucket_id=${bucket} AND name=${name}`;
      }
      res.writeHead(200, {'content-type': 'application/json'}).end('[]');
    } catch { res.writeHead(500).end(); }
  });
  storage.listen(0, '127.0.0.1');
  await once(storage, 'listening');
  env.SUPABASE_URL = 'http://127.0.0.1:' + storage.address().port;
  env.SUPABASE_SERVICE_ROLE_KEY = 'local-only';
  symlinkSync(path.join(root, '.next'), path.join(dir, '.next'), 'dir');
  symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  copyFileSync(path.join(root, 'package.json'), path.join(dir, 'package.json'));
  const first = await startApp(dir, env); apps.push(first);
  const second = await startApp(dir, env); apps.push(second);
  const password = randomBytes(24).toString('hex');
  const hash = await bcrypt.hash(password, 4);
  const customer = await db.user.create({data: {email: 'customer@example.invalid', name: 'Fixture customer',
    role: 'CUSTOMER', phone: 'fixture-phone', passwordHash: hash, adminNote: 'fixture note'}});
  const counterpart = await db.user.create({data: {email: 'transporter@example.invalid', name: 'Fixture transporter',
    role: 'TRANSPORTER', passwordHash: hash}});
  const login = (app, user) => request(app.url, '/api/auth/login', {payload: {email: user.email, password}});
  const c1 = await login(first, customer);
  const c2 = await login(second, customer);
  assert.equal(c1.status, 200); assert.equal(c2.status, 200); assert.notEqual(c1.cookie, c2.cookie);
  assert.deepEqual((await db.mobileLoginRateLimit.findMany()).map(r => r.count).sort(), [2, 2],
    'Both app instances record the ordinary sign-ins in the same database buckets.');
  const other = await login(first, counterpart);
  const native = await request(second.url, '/api/mobile/login', {payload: {email: customer.email, password}});
  assert.equal(other.status, 200); assert.equal(native.status, 200);
  const token = native.body.token;
  assert.equal((await request(first.url, '/api/mobile/overview', {token})).status, 200);
  const close = (cookie, confirmation = 'DELETE', pw = password) =>
    request(first.url, '/api/account/close', {cookie, payload: {password: pw, confirmation}});
  assert.equal((await close(undefined)).status, 401);
  assert.equal((await close(c1.cookie, 'CLOSE')).status, 400);
  assert.equal((await close(c1.cookie, 'DELETE', 'fixture-incorrect')).status, 401);
  const job = await db.transportJob.create({data: {customerId: customer.id, collection: 'Fixture collection',
    delivery: 'Fixture delivery', registration: 'FIXTURE', vehicleMake: 'Example', vehicleModel: 'Example', collectionDate: new Date()}});
  assert.equal((await close(c1.cookie)).status, 409, 'Open work prevents erasure.');
  const quote = await db.quote.create({data: {jobId: job.id, transporterId: counterpart.id, pricePence: 1000, status: 'ACCEPTED'}});
  const booking = await db.booking.create({data: {customerId: customer.id, transporterId: counterpart.id, jobId: job.id,
    quoteId: quote.id, agreedPricePence: 1000, status: 'IN_TRANSIT'}});
  await db.transportJob.update({where: {id: job.id}, data: {status: 'COMPLETED'}});
  assert.equal((await close(c1.cookie)).status, 409, 'Unfinished delivery prevents erasure.');
  await db.booking.update({where: {id: booking.id}, data: {status: 'DELIVERED', customerConfirmedAt: new Date()}});
  const dispute = await db.dispute.create({data: {bookingId: booking.id, raisedById: counterpart.id, reason: 'Fixture dispute'}});
  assert.equal((await close(c1.cookie)).status, 409, 'A counterparty dispute also prevents erasure.');
  await db.dispute.update({where: {id: dispute.id}, data: {status: 'CLOSED'}});
  const review = await db.review.create({data: {bookingId: booking.id, customerId: customer.id,
    transporterId: counterpart.id, rating: 3, body: 'Fixture review', moderationStatus: 'UNDER_REVIEW'}});
  for (const entry of [c1, other]) {
    assert.equal((await close(entry.cookie)).status, 409, 'Both parties keep access while review moderation is open.');
  }
  assert.equal((await db.review.findUnique({where: {id: review.id}})).body, review.body);
  await db.review.update({where: {id: review.id}, data: {moderationStatus: 'VISIBLE'}});
  const payment = await db.bookingPayment.create({data: {bookingId: booking.id, transportValuePence: 1000, depositPence: 0,
    platformFeePence: 100, transporterProceedsPence: 900, remainingBalancePence: 0, paidPence: 1000, status: 'PAID', payoutStatus: 'HELD'}});
  assert.equal((await close(other.cookie)).status, 409, 'Unsettled payout prevents transporter erasure.');
  await db.bookingPayment.update({where: {id: payment.id}, data: {payoutStatus: 'PAID'}});
  const myMessage = await db.message.create({data: {bookingId: booking.id, senderId: customer.id, body: 'Fixture personal text'}});
  const theirMessage = await db.message.create({data: {bookingId: booking.id, senderId: counterpart.id, body: 'Fixture counterparty text'}});
  const expires = new Date(Date.now() + 3_600_000);
  await db.passwordResetToken.create({data: {userId: customer.id, tokenHash: randomBytes(32).toString('hex'), expiresAt: expires}});
  await db.$executeRaw`INSERT INTO "EmailChangeToken" (id,"userId","tokenHash","newEmail","expiresAt")
    VALUES (${randomUUID()},${customer.id},${randomUUID()},'next@example.invalid',${expires})`;
  await db.$executeRaw`INSERT INTO "Notification" (id,"userId",type,title,body)
    VALUES (${randomUUID()},${customer.id},'TEST','Fixture notification','Fixture notification text')`;
  const support = await db.supportConversation.create({data: {userId: customer.id}});
  await db.supportMessage.create({data: {conversationId: support.id, senderId: customer.id, body: 'Fixture support text'}});
  const myAvatar = 'preview/' + customer.id + '/avatar';
  const otherAvatar = 'preview/' + counterpart.id + '/avatar';
  const orphanUpload = customer.id + '/unsigned-file.pdf';
  await db.$executeRaw`INSERT INTO storage.objects VALUES
    ('customer-avatars',${myAvatar}),('customer-avatars',${otherAvatar}),('transporter-verification',${orphanUpload})`;
  const result = await close(c1.cookie);
  assert.equal(result.status, 200, 'Eligible customer completes deletion.');
  assert.equal(typeof result.body.receiptToken, 'string');
  const receipt = await request(second.url, '/api/account/deletion-status', {payload: {receiptToken: result.body.receiptToken}});
  assert.equal(receipt.status, 200);
  assert.equal(receipt.body.status, 'pending');
  assert.equal(await db.user.findUnique({where: {id: customer.id}}), null);
  assert.equal(await db.review.findUnique({where: {id: review.id}}), null);
  assert.equal(await db.user.findUnique({where: {email: customer.email}}), null);
  assert.equal((await db.user.findUnique({where: {id: counterpart.id}})).email, counterpart.email);
  assert.equal(await db.passwordResetToken.count({where: {userId: customer.id}}), 0);
  assert.equal(await db.session.count({where: {userId: customer.id}}), 0);
  assert.deepEqual(await db.$queryRaw`SELECT id FROM "Notification" WHERE "userId"=${customer.id}`, []);
  assert.deepEqual(await db.$queryRaw`SELECT id FROM "EmailChangeToken" WHERE "newEmail"='next@example.invalid'`, []);
  assert.equal(await db.supportConversation.findUnique({where: {id: support.id}}), null);
  assert.equal(await db.message.findFirst({where: {id: myMessage.id, body: myMessage.body}}), null);
  assert.equal((await db.message.findUnique({where: {id: theirMessage.id}})).body, theirMessage.body);
  const saved = await db.booking.findUnique({where: {id: booking.id}, include: {customer: true, job: true, payment: true}});
  assert.equal(saved.customer.accountStatus, 'DELETED');
  assert.notEqual(saved.customer.email, customer.email);
  assert.notEqual(saved.customer.name, customer.name);
  assert.notEqual(saved.job.collection, job.collection);
  assert.notEqual(saved.job.delivery, job.delivery);
  assert.notEqual(saved.job.registration, job.registration);
  assert.equal(saved.transporterId, counterpart.id);
  assert.equal(saved.payment.paidPence, 1000);
  for (const cookie of [c1.cookie, c2.cookie]) assert.equal((await request(second.url, '/api/me', {cookie})).status, 401);
  assert.equal((await request(second.url, '/api/mobile/overview', {token})).status, 401);
  assert.equal((await login(first, customer)).status, 401);
  assert.equal((await request(second.url, '/api/me', {cookie: other.cookie})).body.id, counterpart.id);
  for (let i = 0; !failedRemoval && i < 50; i++) await delay(100);
  assert.equal(failedRemoval, true, 'Unavailable Storage leaves work for a later run.');
  // Advance only the disposable outbox item beyond its late-upload grace
  // period, then process it from a second app process with recovered Storage.
  storageAvailable = true;
  let due = 0;
  for (let i = 0; !due && i < 50; i++) {
    due = await db.$executeRaw`UPDATE "AccountErasureStorage" SET "createdAt"=now()-interval '4 hours',
      "nextAttemptAt"=now() WHERE "userId"=${customer.id} AND "leaseToken" IS NULL`;
    if (!due) await delay(100);
  }
  assert.equal(due, 1);
  const retry = await request(second.url, '/api/cron/account-erasure-storage', {token: env.CRON_SECRET});
  assert.equal(retry.status, 200);
  assert.deepEqual(await db.$queryRaw`SELECT name FROM storage.objects`, [{name: otherAvatar}]);
  const completed = await request(first.url, '/api/account/deletion-status', {payload: {receiptToken: result.body.receiptToken}});
  assert.deepEqual(completed.body, {status: 'completed'});
});
