const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const swc = require('next/dist/build/swc');
const React = require('react');
const {renderToStaticMarkup} = require('react-dom/server');

function load(relative, stubs = {}) {
  const file = path.resolve(relative), mod = new Module(file, module);
  mod.filename = file; mod.paths = module.paths;
  const original = mod.require.bind(mod);
  mod.require = id => id in stubs ? stubs[id] : original(id);
  mod._compile(swc.transformSync(fs.readFileSync(file, 'utf8'), {
    filename: file, jsc: {parser: {syntax: 'typescript', tsx: true}, target: 'es2020', transform: {react: {runtime: 'automatic'}}},
    module: {type: 'commonjs'},
  }).code, file);
  return mod.exports;
}

async function main() {
  let user = null, count = 2, rows = [], queries = [];
  const prisma = {
    transportJob: {
      count: async query => {queries.push(['count', query]); return count;},
      findMany: async query => {queries.push(['findMany', query]); return rows;},
    },
    $queryRaw: async query => {queries.push(['types', query]); return rows.map(row => ({id: row.id, vehicleType: 'Car'}));},
  };
  const directory = load('src/lib/admin-jobs.ts', {
    './auth': {currentUser: async () => user}, './prisma': {prisma}, './job-expiry': load('src/lib/job-expiry.ts'),
  });
  const Page = load('src/app/admin/jobs/page.tsx', {
    '@/lib/admin-jobs': directory,
    'next/link': {__esModule: true, default: ({children, ...props}) => React.createElement('a', props, children)},
    '@/app/components/ApprovedIcon': {__esModule: true, default: () => null},
    '@/app/components/VehiclePhoto': {__esModule: true, default: ({children}) => children},
    './jobs.module.css': {__esModule: true, default: new Proxy({}, {get: (_, key) => String(key)})},
  }).default;
  for (const candidate of [null, {role: 'CUSTOMER', accountStatus: 'ACTIVE'}, {role: 'TRANSPORTER', accountStatus: 'ACTIVE'}, {role: 'ADMIN', accountStatus: 'SUSPENDED'}, {role: 'ADMIN', accountStatus: 'DELETED'}]) {
    user = candidate;
    const html = renderToStaticMarkup(await Page({searchParams: Promise.resolve({q: 'customer'})}));
    assert.match(html, /Sign in as an administrator/);
    assert.equal(queries.length, 0, 'Unauthorised page requests must not query customer jobs or counts');
  }
  user = {id: 'admin', role: 'ADMIN', accountStatus: 'ACTIVE'};
  const tomorrow = new Date(Date.now() + 86400000), yesterday = new Date(Date.now() - 86400000);
  const job = (id, name) => ({id, vehicleMake: 'Ford', vehicleModel: 'Focus', registration: 'AB12 CDE', vehiclePhotoPath: null,
    collection: 'Reading', delivery: 'London', collectionDate: tomorrow, collectionFrom: '09:00', collectionUntil: '17:00',
    running: true, transportType: 'ANY', status: 'OPEN', createdAt: new Date(),
    customer: {id: `customer-${id}`, name, email: `${id}@example.test`, phone: null}, booking: null, _count: {quotes: 0}, quotes: [],
  });
  rows = [job('one', 'First customer'), job('two', 'Second customer')];
  const html = renderToStaticMarkup(await Page({searchParams: Promise.resolve({})}));
  assert.match(html, /First customer/); assert.match(html, /Second customer/);
  assert.match(html, /2 jobs posted/); assert.match(html, /Not booked/);
  assert.equal((html.match(/<details/g) || []).length, 2, 'Unbooked requests from multiple owners are visible');
  const read = queries.find(([kind]) => kind === 'findMany')[1];
  assert.deepEqual(read.where, {}, 'Default directory must include all customer jobs, not just admin-owned or booked jobs');
  assert.equal(read.select.customer.select.passwordHash, undefined);
  assert.equal(read.select.customer.select.sessions, undefined);
  assert.equal(read.take, 25);

  queries = []; count = 51;
  const filtered = await directory.adminJobDirectory({q: '  AB12 & CDE  ', status: 'BOOKED', page: '9999'});
  assert.equal(filtered.page, 3); assert.equal(filtered.pages, 3);
  assert.equal(filtered.q, 'AB12 & CDE');
  assert.equal(queries[1][1].skip, 50);
  assert.deepEqual(queries[0][1].where, queries[1][1].where, 'Count and results must use the same filters');
  assert.equal(queries[1][1].where.AND[0].status, 'BOOKED');
  assert(queries[1][1].where.AND[1].OR.some(condition => condition.customer?.email?.contains === 'AB12 & CDE'));
  const paged = renderToStaticMarkup(await Page({searchParams: Promise.resolve({q: 'AB12 & CDE', status: 'BOOKED', page: '2'})}));
  assert.match(paged, /page=1&amp;q=AB12\+%26\+CDE&amp;status=BOOKED/);
  assert.match(paged, /page=3&amp;q=AB12\+%26\+CDE&amp;status=BOOKED/);

  for (const params of [{status: '__proto__', page: '-2'}, {status: ['OPEN'], page: ['2'], q: ['private']}, {page: 'Infinity'}, {page: '1.5'}]) {
    const result = await directory.adminJobDirectory(params);
    assert.equal(result.page, 1); assert.equal(result.status, 'ALL');
  }
  rows = [{...job('old', 'Old customer'), collectionDate: yesterday}, {...job('rescheduled', 'Other customer'), collectionDate: yesterday,
    quotes: [{status: 'PENDING', expiresAt: null, dateNegotiationStatus: 'PROPOSED', proposedCollectionDate: tomorrow}]}];
  const expired = await directory.adminJobDirectory({});
  assert.equal(expired.jobs[0].displayStatus, 'Expired');
  assert.equal(expired.jobs[1].displayStatus, 'Open', 'A live alternative collection date keeps the request open');
  queries = [];
  await directory.adminJobDirectory({status: 'EXPIRED'});
  assert(queries[0][1].where.AND[0].NOT, 'Expired filter excludes requests still open under the existing expiry policy');
  rows = []; count = 0; queries = [];
  const empty = renderToStaticMarkup(await Page({searchParams: Promise.resolve({q: 'unknown'})}));
  assert.match(empty, /No matching jobs/);
  assert(!queries.some(([kind]) => kind === 'types'), 'Empty pages must not produce an empty SQL IN list');
  console.log('PASS: admin access, unbooked cross-customer jobs, limited data selection, search, status filters, bounded pagination, expiry and empty states.');
}
main().catch(error => {console.error(error); process.exitCode = 1;});
