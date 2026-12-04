const assert = require('node:assert/strict');
const path = require('node:path');
const {afterEach, beforeEach, test} = require('node:test');
const {PrismaClient} = require('@prisma/client');
const load = require('jiti').createJiti(__filename, {alias: {'@': path.resolve(__dirname, '../src')}});
const {mobileQaQueryAllowed, assertMobileQaDatabaseOperation} = load('../src/lib/mobile-qa-database.ts');
const original = {...process.env};
const project = 'yfgalazccebwspcnprig';
const host = 'qa.moveamotor.co.uk';

beforeEach(() => {
  Object.assign(process.env, {MOBILE_QA_MODE: 'true', NEXT_PUBLIC_APP_URL: 'https://' + host,
    MOBILE_QA_DATABASE_PROJECT: project, POSTGRES_PRISMA_URL: `postgresql://postgres@db.${project}.supabase.co/postgres`,
    VERCEL_ENV: 'preview', VERCEL_PROJECT_ID: 'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK', MOBILE_QA_STRIPE_KEY: 'rk_test_' + 'x'.repeat(32)});
});
afterEach(() => {
  for (const key of Object.keys(process.env)) if (!(key in original)) delete process.env[key];
  Object.assign(process.env, original);
});

const future = days => new Date(Date.now() + days * 86400000);
const create = device => {
  const jobId = 'qa-phone-checkout-job-' + device;
  return {id: 'qa-phone-checkout-request-' + device, jobId, activeJobId: jobId,
    quoteId: 'qa-phone-checkout-quote-' + device, customerId: 'qa-customer-a', transporterId: 'qa-phone-checkout-transporter',
    status: 'AWAITING_AUTHORISATION', paymentState: 'PENDING', paymentProvider: 'STRIPE', paymentEnvironment: 'preview',
    pricePence: 100, authorisedAmountPence: 110, collectionDate: future(3), collectionFrom: '09:00',
    collectionUntil: '17:00', respondBy: future(1)};
};
const session = {checkoutSessionId: 'cs_test_DedicatedFixtureOnly'};
const authorised = () => ({status: 'AWAITING_TRANSPORTER', paymentState: 'AUTHORISED', paymentIntentId: 'pi_TestOnly',
  respondBy: future(1), authorisationExpiresAt: future(7)});
const allowed = (operation, args) => mobileQaQueryAllowed('AvailabilityRequest', operation, args);

test('only the two exact pending requests, test checkout references and authorisations are writable', () => {
  for (const device of ['ios', 'android']) {
    const row = create(device), where = {id: row.id};
    assert.equal(allowed('create', {data: row}), true);
    assert.equal(allowed('update', {where, data: session}), true);
    assert.equal(allowed('update', {where, data: authorised()}), true);
    for (const modification of [{id: 'historic-request'}, {jobId: 'another-job'}, {activeJobId: null},
      {quoteId: 'qa-phone-checkout-quote-' + (device === 'ios' ? 'android' : 'ios')}, {customerId: 'qa-customer-b'},
      {transporterId: 'qa-transporter-a'}, {pricePence: 101}, {authorisedAmountPence: 111}, {paymentProvider: 'TEST'},
      {paymentEnvironment: 'production'}, {paymentState: 'AUTHORISED'}, {status: 'BOOKED'}, {bookingId: 'paid-record'},
      {collectionFrom: '99:99'}, {respondBy: new Date(NaN)}, {job: {update: {status: 'BOOKED'}}}]) {
      assert.equal(allowed('create', {data: {...row, ...modification}}), false, Object.keys(modification)[0]);
    }
    for (const data of [{checkoutSessionId: 'cs_live_LiveSession'}, {checkoutSessionId: {set: session.checkoutSessionId}},
      {...session, customerId: 'qa-customer-b'}, {...authorised(), paymentIntentId: 'test_auth_fake'},
      {...authorised(), respondBy: future(8)}, {...authorised(), status: 'CAPTURING'}, {paymentState: 'RELEASED'}]) {
      assert.equal(allowed('update', {where, data}), false);
    }
    for (const operation of ['updateMany', 'upsert', 'delete', 'createMany']) assert.equal(allowed(operation, {where, data: session}), false);
    for (const badWhere of [{id: 'historic-request'}, {OR: [where]}, {...where, customerId: 'qa-customer-b'}]) {
      assert.equal(allowed('update', {where: badWhere, data: session}), false);
    }
  }
});

test('Prisma permits parameterised locking only on the two disposable jobs', async () => {
  // Intercept before query() so the genuine Prisma Sql argument is tested without opening a database connection.
  const client = new PrismaClient().$extends({query: {$allOperations: ({model, operation, args}) => {
    assertMobileQaDatabaseOperation(model, operation, args, new Headers({host}));
    return Promise.resolve([]);
  }}});
  try {
    for (const device of ['ios', 'android']) {
      const job = create(device).jobId;
      await client.$queryRaw`SELECT "id" FROM "TransportJob" WHERE "id"=${job} FOR UPDATE`;
      await assert.rejects(client.$queryRawUnsafe('SELECT "id" FROM "TransportJob" WHERE "id"=$1 FOR UPDATE', job), /disabled/);
      await assert.rejects(client.$queryRaw`SELECT "id" FROM "TransportJob" WHERE "id"=${job} OR true FOR UPDATE`, /disabled/);
    }
    await assert.rejects(client.$queryRaw`SELECT "id" FROM "TransportJob" WHERE "id"=${'qa-job-active-a'} FOR UPDATE`, /disabled/);
    await assert.rejects(client.$executeRaw`UPDATE "TransportJob" SET "status"='BOOKED' WHERE "id"=${create('ios').jobId}`, /disabled/);
  } finally {await client.$disconnect();}
});

test('the QA checkout exception requires a correctly scoped server environment and approved host', () => {
  const args = {where: {id: create('ios').id}, data: session};
  assert.throws(() => assertMobileQaDatabaseOperation('AvailabilityRequest', 'update', args, new Headers({host: 'moveamotor.co.uk'})), /approved test host/);
  for (const [name, value] of [['MOBILE_QA_STRIPE_KEY', 'rk_live_wrongmode'], ['MOBILE_QA_STRIPE_KEY', ''],
    ['MOBILE_QA_DATABASE_PROJECT', 'srqhjgrhgyyfdaxckjum'], ['VERCEL_ENV', 'production'], ['MOBILE_QA_MODE', 'false']]) {
    const previous = process.env[name];
    process.env[name] = value;
    assert.equal(allowed('update', args), false, name);
    process.env[name] = previous;
  }
});
