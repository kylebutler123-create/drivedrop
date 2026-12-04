// Real PostgreSQL SQL in an in-memory PGlite instance. No network or hosted DB.
const {test, before, after} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const {createHash} = require('node:crypto');
const {renderBaseline} = require('./prepare.cjs');
const {createFixtureBundle, validateProjectRef, USERS} = require('./fixtures.cjs');
const manifest = require('./schema-manifest.json');
const testProject = 'abcdefghijklmnopqrst';
let db, bundle;
async function exec(sql) {
  try {return await db.exec(sql);} catch (cause) {
    const error = new Error(`PostgreSQL ${cause.code || 'error'}: ${cause.message}`);
    error.code = cause.code; throw error;
  }
}
async function rejectTransaction(sql, message) {
  try {await assert.rejects(() => exec(sql), error => message.test(error.message));}
  finally {await db.exec('ROLLBACK');}
}
before(async () => {
  if (!process.env.PGLITE_MODULE) throw new Error('Set PGLITE_MODULE to an isolated @electric-sql/pglite installation (tested: 0.3.14 and 0.6.1)');
  const {PGlite} = require(process.env.PGLITE_MODULE);
  db = await PGlite.create();
  await exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth; CREATE TABLE auth.users(id TEXT);
    CREATE SCHEMA storage; CREATE TABLE storage.objects(id TEXT); CREATE TABLE storage.buckets(id TEXT);
    GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;`);
});
after(async () => {if (db) await db.close();});

test('project binding rejects placeholders and all existing hosted projects', async () => {
  for (const project of ['__QA_PROJECT_REF__', 'srqhjgrhgyyfdaxckjum', 'yozbuuvebzxitoqrvyer', 'gviakvzdhchwqbrqcpks', 'invalid']) {
    assert.throws(() => validateProjectRef(project));
  }
  await rejectTransaction(fs.readFileSync(path.join(__dirname, 'baseline.sql'), 'utf8'), /project-bound target/);
  assert.equal((await db.query(`SELECT count(*)::integer AS n FROM information_schema.tables WHERE table_schema='public'`)).rows[0].n, 0);
});

test('baseline refuses existing application data, Auth users and Storage objects/buckets without deleting them', async () => {
  await exec(`CREATE TABLE public.existing_data(value TEXT); INSERT INTO public.existing_data VALUES ('retain');`);
  await rejectTransaction(renderBaseline(testProject), /empty application schema/);
  assert.equal((await db.query('SELECT value FROM public.existing_data')).rows[0].value, 'retain');
  await exec('DROP TABLE public.existing_data');
  for (const [table, message] of [['auth.users', /Auth users/], ['storage.objects', /Storage objects/], ['storage.buckets', /Storage buckets/]]) {
    await exec(`INSERT INTO ${table} VALUES ('retain')`);
    await rejectTransaction(renderBaseline(testProject), message);
    assert.equal((await db.query(`SELECT count(*)::integer AS n FROM ${table}`)).rows[0].n, 1);
    await exec(`DELETE FROM ${table}`);
  }
});

test('fresh baseline creates exactly 32 application tables and preserves current defaults', async () => {
  await exec(renderBaseline(testProject));
  const tables = (await db.query(`SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename`)).rows.map(row => row.tablename);
  assert.deepEqual(tables, manifest.tables);
  const marker = (await db.query('SELECT project_ref, baseline_version FROM qa_mobile_control.installation')).rows[0];
  assert.deepEqual(marker, {project_ref: testProject, baseline_version: 'qa-mobile-v1'});
  const defaults = (await db.query(`SELECT table_name, column_name, column_default FROM information_schema.columns
    WHERE table_schema='public' AND ((table_name='Booking' AND column_name='status') OR (table_name='TransporterCancellationFee' AND column_name='amountPence'))`)).rows;
  assert.match(defaults.find(row => row.table_name === 'Booking').column_default, /PENDING_PAYMENT/);
  assert.match(defaults.find(row => row.table_name === 'TransporterCancellationFee').column_default, /5000/);
  await rejectTransaction(renderBaseline(testProject), /existing application\/operations schema/);
});

test('RLS and effective SQL privileges deny every application table to client/service API roles', async () => {
  const rows = (await db.query(`SELECT c.oid, n.nspname, c.relname, c.relrowsecurity
    FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname IN ('public','qa_mobile_control') AND c.relkind='r'`)).rows;
  assert.equal(rows.length, 33);
  for (const row of rows) {
    assert.equal(row.relrowsecurity, true);
    for (const role of ['anon', 'authenticated', 'service_role']) {
      const privileges = await db.query(`SELECT has_table_privilege($1, $2::oid, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') AS allowed`, [role, row.oid]);
      assert.equal(privileges.rows[0].allowed, false);
      if (Number((await db.query('SHOW server_version_num')).rows[0].server_version_num) >= 170000) {
        assert.equal((await db.query(`SELECT has_table_privilege($1,$2::oid,'MAINTAIN') AS allowed`, [role, row.oid])).rows[0].allowed, false);
      }
    }
  }
  for (const role of ['anon', 'authenticated', 'service_role']) {
    await exec(`SET ROLE ${role}`);
    await assert.rejects(() => exec('SELECT * FROM public."User"'), /permission denied/);
    await assert.rejects(() => exec('INSERT INTO public."MobileLoginRateLimit" VALUES (repeat(\'a\',64),1,now())'), /permission denied/);
    await exec('RESET ROLE');
  }
});

test('four independent hashed credentials seed once; wrong-target and duplicate seed refuse changes', async () => {
  bundle = await createFixtureBundle(testProject);
  assert.equal(new Set(bundle.credentials.map(user => user.password)).size, 4);
  assert.ok(bundle.credentials.every(user => user.password.length === 32 && !bundle.sql.includes(user.password)));
  const wrong = await createFixtureBundle('bcdefghijklmnopqrstu');
  await rejectTransaction(wrong.sql, /target\/version mismatch/);
  assert.equal((await db.query('SELECT count(*)::integer AS n FROM public."User"')).rows[0].n, 0);
  await exec(bundle.sql);
  for (const user of bundle.credentials) {
    const stored = (await db.query('SELECT "passwordHash","dailyJobEmails","role" FROM public."User" WHERE id=$1', [user.id])).rows[0];
    assert.equal(await bcrypt.compare(user.password, stored.passwordHash), true);
    assert.equal(await bcrypt.compare('incorrect', stored.passwordHash), false);
    assert.equal(stored.dailyJobEmails, false);
    assert.equal(stored.role, user.role);
  }
  await rejectTransaction(bundle.sql, /already seeded/);
  for (const [table, expected] of Object.entries(bundle.expectedCounts)) {
    assert.equal((await db.query(`SELECT count(*)::integer AS n FROM public."${table}"`)).rows[0].n, expected, table);
  }
});

test('fixture ownership and active-delivery cases match native customer/transporter visibility', async () => {
  for (const [id, expected] of [['qa-customer-a', 2], ['qa-customer-b', 1]]) {
    const rows = (await db.query(`SELECT id FROM public."Booking" WHERE "customerId"=$1 AND "customerConfirmedAt" IS NULL
      AND status NOT IN ('PENDING_PAYMENT','CANCELLED')`, [id])).rows;
    assert.equal(rows.length, expected);
    assert.ok(rows.every(row => row.id.endsWith(id.endsWith('a') ? '-a' : '-b')));
  }
  for (const id of ['qa-transporter-a', 'qa-transporter-b']) {
    assert.equal((await db.query(`SELECT count(*)::integer AS n FROM public."Booking" WHERE "transporterId"=$1
      AND status NOT IN ('PENDING_PAYMENT','DELIVERED','CANCELLED')`, [id])).rows[0].n, 1);
  }
  for (const user of USERS) {
    assert.equal((await db.query('SELECT count(*)::integer AS n FROM public."Notification" WHERE "userId"=$1', [user.id])).rows[0].n, 1);
  }
  assert.equal((await db.query(`SELECT count(*)::integer AS n FROM public."BookingPayment" WHERE provider<>'TEST' OR "providerReference" IS NOT NULL`)).rows[0].n, 0);
  assert.equal((await db.query(`SELECT count(*)::integer AS n FROM public."TransporterVerification"
    WHERE "profileImagePath" IS NOT NULL OR "transporterPhotoPath" IS NOT NULL OR "truckPhotoPath" IS NOT NULL`)).rows[0].n, 0);
});

test('raw web-read tables and collection/delivery columns are usable with empty upload/bank data', async () => {
  const messages = (await db.query(`SELECT m.id, (SELECT count(*) FROM public."MessageAttachment" a WHERE a."messageId"=m.id)::integer AS attachments
    FROM public."Message" m WHERE m."bookingId"='qa-booking-active-a'`)).rows;
  assert.equal(messages.length, 2); assert.ok(messages.every(row => row.attachments === 0));
  const booking = (await db.query(`SELECT "podRecipientName","podNotes","podSubmittedAt","pocReleasedByName","pocCondition","pocDamageNotes","pocSubmittedAt"
    FROM public."Booking" WHERE id='qa-booking-active-a'`)).rows[0];
  assert.ok(Object.values(booking).every(value => value === null));
  assert.equal((await db.query(`SELECT "vehicleType" FROM public."TransportJob" WHERE id='qa-job-active-a'`)).rows[0].vehicleType, 'CAR');
  assert.equal((await db.query('SELECT count(*)::integer AS n FROM public."TransporterPayoutDetails"')).rows[0].n, 0);
});

test('limiter, collection-window, transport-type and review-note CHECK constraints reject invalid rows', async () => {
  for (const sql of [
    `INSERT INTO public."MobileLoginRateLimit" VALUES (repeat('a',64),0,now())`,
    `INSERT INTO public."MobileLoginRateLimit" VALUES ('raw-email@example.invalid',1,now())`,
    `UPDATE public."TransportJob" SET "transportType"='INVALID' WHERE id='qa-job-active-a'`,
    `UPDATE public."Quote" SET "proposedCollectionDate"=now(),"proposedCollectionFrom"='15:00',"proposedCollectionUntil"='09:00' WHERE id='qa-quote-active-a'`,
    `INSERT INTO public."DisputeReviewNote"(id,"disputeId",kind,body) VALUES ('invalid','missing','INVALID','body')`,
    `INSERT INTO public."DisputeReviewNote"(id,"disputeId",kind,body) VALUES ('invalid','missing','REVIEW','')`,
  ]) await assert.rejects(() => exec(sql), error => error.code === '23514');
  const key = createHash('sha256').update('fixture-limit').digest('hex');
  await db.query('INSERT INTO public."MobileLoginRateLimit" VALUES ($1,1,now())', [key]);
  await db.query('DELETE FROM public."MobileLoginRateLimit" WHERE "keyHash"=$1', [key]);
});

test('foreign keys and login uniqueness prevent orphan sessions or duplicate accounts', async () => {
  await assert.rejects(() => exec(`INSERT INTO public."Session" (id,"tokenHash","userId","expiresAt") VALUES ('orphan','hash','missing',now())`), error => error.code === '23503');
  await assert.rejects(() => exec(`UPDATE public."User" SET email='customer.a@example.invalid' WHERE id='qa-customer-b'`), error => error.code === '23505');
  const tokenHash = createHash('sha256').update('test-only-revocable-session').digest('hex');
  await db.query(`INSERT INTO public."Session" (id,"tokenHash","userId","expiresAt") VALUES ('qa-rehearsal-session',$1,'qa-customer-a',now()+interval '14 days')`, [tokenHash]);
  const row = (await db.query(`SELECT u.id,u.role,u."accountStatus" FROM public."Session" s JOIN public."User" u ON u.id=s."userId"
    WHERE s."tokenHash"=$1 AND s."expiresAt">now()`, [tokenHash])).rows[0];
  assert.deepEqual(row, {id: 'qa-customer-a', role: 'CUSTOMER', accountStatus: 'ACTIVE'});
  await db.query('DELETE FROM public."Session" WHERE "tokenHash"=$1', [tokenHash]);
  assert.equal((await db.query('SELECT count(*)::integer AS n FROM public."Session"')).rows[0].n, 0);
});

test('operator verification returns only the expected metadata and synthetic counts', async () => {
  const result = await db.query(fs.readFileSync(path.join(__dirname, 'verify.sql'), 'utf8'));
  const report = result.rows[0].qa_mobile_verification;
  assert.equal(report.project_ref, testProject);
  assert.equal(report.fixtures_seeded, true);
  assert.equal(report.application_table_count, 32);
  assert.equal(report.rls_table_count, 33);
  assert.equal(report.forbidden_client_grants, 0);
  assert.equal(report.non_fixture_users, 0);
  assert.equal(report.external_payment_identifiers, 0);
  assert.equal(report.customer_a_active, 2);
  assert.equal(report.transporter_a_active, 1);
  assert.doesNotMatch(JSON.stringify(report), /password|\$2[aby]\$/i);
});

test('phone checkout seed targets the enrolled QA DB, adds two eligible quotes and leaves existing deliveries alone', async () => {
  const seed = fs.readFileSync(path.join(__dirname, 'seed-phone-checkout.sql'), 'utf8');
  const original = async table => (await db.query(`SELECT * FROM public."${table}" WHERE id NOT LIKE 'qa-phone-checkout-%' ORDER BY id`)).rows;
  const tables = ['User', 'TransporterVerification', 'VerificationDocument', 'TransportJob', 'Quote',
    'Booking', 'BookingPayment', 'AvailabilityRequest', 'FinanceEvent', 'Notification'];
  const before = await Promise.all(tables.map(original));
  await assert.rejects(() => exec(seed), /seeded phone QA installation/);
  await db.query("UPDATE qa_mobile_control.installation SET project_ref=$1", ['yfgalazccebwspcnprig']);
  await exec(seed);
  const snapshot = async () => (await db.query(`SELECT j.id, j."collectionDate", q.id AS quote, q."pricePence", q."expiresAt"
    FROM public."Quote" q JOIN public."TransportJob" j ON q."jobId" = j.id
    JOIN public."TransporterVerification" v ON q."transporterId" = v."transporterId"
    JOIN public."VerificationDocument" d ON v.id=d."verificationId"
    WHERE j."customerId"='qa-customer-a' AND j.status='QUOTED' AND q.status='PENDING' AND q."pricePence"=100
      AND v.status='APPROVED' AND d.status='APPROVED' AND d.type='INSURANCE'
      AND d."expiresAt">now() AND j."collectionDate">now() AND q."expiresAt">now() ORDER BY j.id`)).rows;
  const first = await snapshot();
  assert.deepEqual(first.map(q => q.quote), ['qa-phone-checkout-quote-android', 'qa-phone-checkout-quote-ios']);
  assert.ok(first.every(q => q.id === q.quote.replace('-quote-', '-job-')));
  assert.equal((await db.query(fs.readFileSync(path.join(__dirname,'verify.sql'),'utf8'))).rows[0].qa_mobile_verification.non_fixture_users, 0);
  await exec(seed);
  assert.deepEqual(await snapshot(), first);
  assert.deepEqual(await Promise.all(tables.map(original)), before);
  await db.query("UPDATE public.\"Quote\" SET \"pricePence\"=101 WHERE id='qa-phone-checkout-quote-ios'");
  await assert.rejects(() => exec(seed), /Conflicting phone checkout quote/);
  assert.equal((await db.query("SELECT \"pricePence\" FROM public.\"Quote\" WHERE id='qa-phone-checkout-quote-ios'")).rows[0].pricePence,101);
});
