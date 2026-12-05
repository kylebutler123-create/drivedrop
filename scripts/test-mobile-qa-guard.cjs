// Isolated QA-boundary regressions; no live database or network access.
const {test, afterEach} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const swc = require('next/dist/build/swc');
const {NextRequest} = require('next/server');
const root = path.resolve(__dirname, '..');
const env = {...process.env};
const host = 'qa.moveamotor.co.uk';
const origin = `https://${host}`;
const project = 'abcdefghijklmnopqrst';
function configure() {
  process.env.MOBILE_QA_MODE = 'true';
  process.env.NEXT_PUBLIC_APP_URL = origin;
  process.env.MOBILE_QA_DATABASE_PROJECT = project;
  process.env.POSTGRES_PRISMA_URL = `postgresql://postgres:placeholder@db.${project}.supabase.co:5432/postgres`;
}
afterEach(() => {for (const key of Object.keys(process.env)) if (!(key in env)) delete process.env[key]; Object.assign(process.env, env);});
function loader(stubs = {}) {
  const cache = new Map();
  function load(file) {
    file = path.resolve(root, file);
    if (!path.extname(file)) file += '.ts';
    if (cache.has(file)) return cache.get(file).exports;
    const module = {exports:{}}; cache.set(file, module);
    const {code} = swc.transformSync(fs.readFileSync(file, 'utf8'), {filename:file, jsc:{parser:{syntax:'typescript',tsx:file.endsWith('.tsx')},transform:{react:{runtime:'automatic'}},target:'es2022'},module:{type:'commonjs'}});
    const localRequire = id => {
      if (id in stubs) return stubs[id];
      if (id.startsWith('@/')) return load('src/' + id.slice(2));
      if (id.startsWith('.')) return load(path.resolve(path.dirname(file), id));
      return require(id);
    };
    new Function('require','module','exports',code)(localRequire,module,module.exports);
    return module.exports;
  }
  return load;
}
const request = (pathname, method='GET', headers={}) => new NextRequest(origin + pathname, {method,headers:{host,...headers}});

test('reviewer locations use only the two offline depots and active bookings of the review pair', async () => {
  configure();
  const project = 'yfgalazccebwspcnprig';
  Object.assign(process.env,{MOBILE_QA_DATABASE_PROJECT:project,POSTGRES_PRISMA_URL:`postgresql://postgres:placeholder@db.${project}.supabase.co/db`,
    VERCEL_ENV:'preview',VERCEL_PROJECT_ID:'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK'});
  let user={id:'qa-transporter-a',role:'TRANSPORTER',accountStatus:'ACTIVE'};
  const id='qarev-booking-b576e847-ea4c-4959-a867-41bcacdcd8ba', job=id.replace('booking','job');
  const load=loader({'@/lib/auth':{currentUser:async()=>user},'@/lib/prisma':{prisma:{booking:{findFirst:async({where})=>{
    assert.equal(where.customerId,'qa-customer-a'); assert.equal(where.transporterId,'qa-transporter-a');
    assert.equal(where.id,id);return {job:{collection:'Depot BS1 1AA',delivery:'Depot OX1 1AA'}};
  }}}}});
  const locations=load('src/app/api/jobs/locations/route.ts').GET;
  const radius=load('src/app/api/jobs/radius/route.ts').POST;
  const map=load('src/app/api/bookings/[id]/map-areas/route.ts').GET;
  const hits=await (await locations(request('/api/jobs/locations?q=bristol'))).json();
  assert.equal(hits.hits[0].origin.postcode,'BS1 1AA');
  const reqBody={origin:hits.hits[0].origin,jobs:[{id:job,collection:'Fictional depot OX1 1AA'},{id:'qa-job-b',collection:'BS1 1AA'}]};
  const radiusRequest=()=>new Request(origin+'/api/jobs/radius',{method:'POST',headers:{host},body:JSON.stringify(reqBody)});
  const result=await (await radius(radiusRequest())).json();
  assert.ok(result.distances[0].miles>55 && result.distances[0].miles<70);
  assert.equal(result.distances[1].miles,null);
  const mapRequest=request('/api/bookings/'+id+'/map-areas');
  assert.equal((await (await map(mapRequest,{params:Promise.resolve({id})})).json()).schematic,true);
  assert.equal((await map(mapRequest,{params:Promise.resolve({id:'qa-booking-active-b'})})).status,403);
  user={...user,id:'qa-transporter-b'};
  assert.equal((await locations(request('/api/jobs/locations?q=bristol'))).status,403);
  assert.equal((await radius(radiusRequest())).status,403);
  assert.equal((await map(mapRequest,{params:Promise.resolve({id})})).status,403);
  user={id:'qa-customer-a',role:'CUSTOMER',accountStatus:'ACTIVE'};
  assert.equal((await map(mapRequest,{params:Promise.resolve({id})})).status,200);
  assert.equal((await locations(request('/api/jobs/locations?q=bristol'))).status,403);
});

test('only the isolated phone project can start or resume the two sandbox checkouts', () => {
  configure();
  const {middleware} = loader()('middleware.ts');
  const project = 'yfgalazccebwspcnprig';
  Object.assign(process.env, {
    MOBILE_QA_DATABASE_PROJECT: project,
    POSTGRES_PRISMA_URL: `postgresql://postgres:placeholder@db.${project}.supabase.co:5432/postgres`,
    VERCEL_ENV: 'preview', VERCEL_PROJECT_ID: 'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK',
    MOBILE_QA_STRIPE_KEY: 'rk_test_offlineFixture',
  });
  const route = (url='/api/bookings', method='POST', headers={}) => middleware(request(url,method,headers));
  for (const [url, method] of [['/api/bookings','POST'], ['/api/availability/authorise','GET'],
    ['/api/availability/authorise','HEAD'], ['/api/availability/authorise','POST']]) {
    assert.equal(route(url,method).headers.get('x-middleware-next'),'1',`${method} ${url}`);
    assert.equal(route(url,method,{'next-action':'action-id'}).status,403);
  }
  for (const [url, method] of [['/api/bookings','GET'], ['/api/availability/authorise','PUT'], ['/api/stripe/webhook','POST']]) {
    assert.equal(route(url,method).status,403,`${method} ${url}`);
  }
  assert.equal(route('/api/bookings','POST',{origin:'https://outside.invalid'}).status,403);
  assert.equal(route('/api/bookings','POST',{'x-forwarded-host':'moveamotor.co.uk'}).status,503);
  const {mobileQaCheckoutConfigured} = loader()('src/lib/mobile-qa-checkout.ts');
  for (const [key, value] of [['VERCEL_ENV','production'], ['VERCEL_PROJECT_ID','other-preview'],
    ['MOBILE_QA_STRIPE_KEY',''], ['MOBILE_QA_STRIPE_KEY','rk_live_offlineFixture']]) {
    const previous = process.env[key];
    process.env[key] = value;
    assert.equal(mobileQaCheckoutConfigured(),false,key);
    // Reviewer simulation on the exact QA preview needs no Stripe key.
    assert.equal(route().status,key === 'MOBILE_QA_STRIPE_KEY' ? 200 : 403,key);
    process.env[key] = previous;
  }
  configure();
  assert.equal(route().status,403,'other valid QA project');
});

test('reviewer routes and model writes require the pinned preview and generated review namespace', () => {
  configure();
  const load=loader();
  const {mobileQaQueryAllowed}=load('src/lib/mobile-qa-database.ts');
  const {middleware}=load('middleware.ts');
  const {newReviewId,reviewActorAllowed}=load('src/lib/mobile-qa-review.ts');
  const id=newReviewId('job'), quoteId=newReviewId('quote');
  const job={id,customerId:'qa-customer-a',collection:'QA collection',delivery:'QA delivery',vehicleMake:'QA',vehicleModel:'Sample',
    running:true,transportType:'ANY',vehiclePhotoPath:null,collectionDate:new Date(),collectionFrom:'09:00',collectionUntil:'17:00'};
  const quote={id:quoteId,jobId:id,transporterId:'qa-transporter-a',expiresAt:null,pricePence:4500,
    proposedCollectionDate:null,proposedCollectionFrom:null,proposedCollectionUntil:null,dateNegotiationStatus:'ORIGINAL'};
  assert.equal(mobileQaQueryAllowed('TransportJob','create',{data:job}),false);
  Object.assign(process.env,{MOBILE_QA_DATABASE_PROJECT:'yfgalazccebwspcnprig',POSTGRES_PRISMA_URL:'postgresql://postgres:placeholder@db.yfgalazccebwspcnprig.supabase.co:5432/postgres',
    VERCEL_ENV:'preview',VERCEL_PROJECT_ID:'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK'});
  for(const [path,method] of [['/api/jobs','POST'],['/api/quotes','POST'],['/api/availability','PATCH'],['/api/bookings/messages','POST'],['/api/bookings/status','PATCH']]) {
    assert.equal(middleware(request(path,method)).headers.get('x-middleware-next'),'1', path);
    assert.equal(middleware(request(path,method,{'next-action':'x'})).status,403,path);
    assert.equal(middleware(request(path,method,{'x-forwarded-host':'other.invalid'})).status,503,path);
  }
  assert.equal(mobileQaQueryAllowed('TransportJob','create',{data:job}),true);
  assert.equal(mobileQaQueryAllowed('TransportJob','create',{data:{...job,customerId:'qa-customer-b'}}),false);
  assert.equal(mobileQaQueryAllowed('TransportJob','create',{data:{...job,id:'qa-job-active-a'}}),false);
  assert.equal(mobileQaQueryAllowed('TransportJob','create',{data:{...job,quotes:{create:{}}}}),false);
  assert.equal(mobileQaQueryAllowed('Quote','create',{data:quote}),true);
  assert.equal(mobileQaQueryAllowed('Quote','create',{data:{...quote,transporterId:'qa-transporter-b'}}),false);
  assert.equal(mobileQaQueryAllowed('Quote','create',{data:{...quote,jobId:'qa-job-open-a'}}),false);
  assert.equal(mobileQaQueryAllowed('Quote','update',{where:{id:'qa-quote-active-a'},data:{status:'WITHDRAWN'}}),false);
  assert.equal(reviewActorAllowed({id:'qa-customer-a',role:'TRANSPORTER'}),false);
  assert.equal(reviewActorAllowed({id:'qa-transporter-b',role:'TRANSPORTER'}),false);
});
test('only the pinned reviewer accounts can mark their own notifications read', async () => {
  configure();
  const {PrismaClient} = require('@prisma/client');
  const {mobileQaQueryAllowed} = loader()('src/lib/mobile-qa-database.ts');
  const writes = [];
  const base = new PrismaClient();
  const prisma = base.$extends({query: {$allOperations: ({model,operation,args}) => {
    assert.equal(mobileQaQueryAllowed(model,operation,args),true);
    writes.push(args);
    return Promise.resolve(1);
  }}});
  let user = {id:'qa-customer-a',role:'CUSTOMER'};
  const load = loader({'@/lib/auth':{currentUser:async()=>user},'@/lib/prisma':{prisma}});
  const {PATCH} = load('src/app/api/notifications/route.ts');
  const {middleware} = load('middleware.ts');
  const pathname = '/api/notifications';
  const mark = (body,headers={}) => PATCH(new Request(origin + pathname,
    {method:'PATCH',headers:{host,...headers},body:JSON.stringify(body)}));
  const allowed = args => mobileQaQueryAllowed(undefined,'$executeRaw',args);
  try {
    assert.equal(middleware(request(pathname,'PATCH')).status,403);
    assert.equal((await mark({all:true})).status,403);
    const reviewProject = 'yfgalazccebwspcnprig';
    Object.assign(process.env,{MOBILE_QA_DATABASE_PROJECT:reviewProject,
      POSTGRES_PRISMA_URL:`postgresql://postgres:placeholder@db.${reviewProject}.supabase.co:5432/postgres`,
      VERCEL_ENV:'preview',VERCEL_PROJECT_ID:'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK'});
    assert.equal(middleware(request(pathname,'PATCH')).headers.get('x-middleware-next'),'1');
    assert.equal(middleware(request(pathname,'PATCH',{origin:'https://outside.invalid'})).status,403);
    assert.equal((await mark({all:true},{host:'other.invalid'})).status,403);
    const other = 'qa-notification-qa-transporter-a';
    assert.equal((await mark({id:other,userId:'qa-transporter-a'})).status,200);
    user = {id:'qa-transporter-a',role:'TRANSPORTER'};
    assert.equal((await mark({all:true,userId:'qa-customer-a'})).status,200);
    const [one,all] = writes;
    const update = 'UPDATE "Notification" SET "readAt"=COALESCE("readAt",NOW()) WHERE ';
    assert.deepEqual(one.strings,[update + '"id"=',' AND "userId"=','']);
    assert.deepEqual(one.values,[other,'qa-customer-a']);
    assert.deepEqual(all.strings,[update + '"userId"=','']);
    assert.deepEqual(all.values,['qa-transporter-a']);
    assert.equal(allowed({strings:all.strings,values:['qa-customer-b']}),false);
    assert.equal(allowed({strings:[update + '"id"=',''],values:['qa-customer-a']}),false);
    assert.equal(allowed({strings:[...one.strings.slice(0,2),' OR TRUE'],values:one.values}),false);
    assert.equal(mobileQaQueryAllowed(undefined,'$executeRawUnsafe',all),false);
    for (user of [{id:'qa-customer-b',role:'CUSTOMER'},{id:'qa-transporter-a',role:'CUSTOMER'},null]) {
      assert.equal((await mark({all:true})).status,user ? 403 : 401);
    }
    configure();
    assert.equal(allowed(one),false);
    assert.equal(allowed(all),false);
    assert.equal(writes.length,2);
  } finally {await base.$disconnect();}
});

test('QA serves only approved reads and auth changes; all other methods and entry points fail closed', () => {
  configure();
  const {middleware} = loader()('middleware.ts');
  for (const [url,method] of [['/api/mobile/overview','GET'],['/api/my-bookings?scope=messages','GET'],['/account','GET'],['/customer?bookingId=fixture','GET'],['/api/auth/login','POST'],['/api/mobile/login','POST'],['/api/mobile/logout','POST'],['/api/mobile/open-web','POST'],['/api/account/password','PUT'],['/_next/static/chunks/app.js','GET']]) {
    const response = middleware(request(url,method));
    assert.equal(response.headers.get('x-middleware-next'),'1',`${method} ${url}`);
    assert.match(response.headers.get('cache-control'),/no-store/);
  }
  for (const [url,method] of [['/api/auth/register','POST'],['/api/auth/password-reset','PATCH'],['/api/account/email/confirm?token=x','GET'],['/api/cron/daily-job-summary','GET'],['/api/stripe/webhook','POST'],['/api/account/stripe-connect','GET'],['/api/availability','PATCH'],['/api/verification-documents/a','GET'],['/api/transporter/verification/documents/direct','POST'],['/api/messages/attachments/a','GET'],['/_next/image?url=https://example.invalid/file','GET'],['/account','POST'],['/customer','POST'],['/_next/static/chunks/app.js','POST'],['/api/mobile/overview','DELETE'],['/api/future-write','POST']]) {
    assert.equal(middleware(request(url,method)).status,403,`${method} ${url}`);
  }
  assert.equal(middleware(request('/api/auth/login','POST',{'next-action':'action-id'})).status,403);
  assert.equal(middleware(request('/api/auth/login','POST',{origin:'https://outside.invalid'})).status,403);
});

test('website launch and original mobile artwork/fonts are readable without widening write or path access', () => {
  configure();
  const {middleware} = loader()('middleware.ts');
  const assets = [
    '/mobile-app/transport-hero.webp',
    '/mobile-public/premium-coast.webp',
    '/mobile-public/customer.webp',
    '/mobile-public/about.webp',
    '/mobile-public/plus-jakarta-sans-latin-400-normal.woff2',
    '/mobile-public/plus-jakarta-sans-latin-700-normal.woff2',
    '/mobile-public/plus-jakarta-sans-latin-800-normal.woff2',
    '/orange-design-preview/assets/drivedrop-sans-regular.woff',
    '/orange-design-preview/assets/drivedrop-sans-bold.woff',
    '/orange-design-preview/assets/caveat.ttf',
  ];
  for (const asset of assets) assert.ok(fs.existsSync(path.join(root, 'public', asset)),asset);
  const displayPages = ['/app', '/payments', '/transporter/proceeds', '/transporter/verification',
    '/about', '/for-customers', '/for-transporters', '/contact', '/register', '/forgot-password',
    '/reset-password', '/get-quotes', '/delete-account', '/delete-account/receipt', '/qa/phone-checks', '/customer/manage-requests', '/transporter/manage-deliveries',
    '/transporter/profile/qa-transporter-a?from=quotes', '/transporter/profile/qa-transporter-b'];
  for (const url of [...displayPages, '/api/availability', '/api/account/payout-details', ...assets]) {
    for (const method of ['GET', 'HEAD']) {
      const response = middleware(request(url, method));
      assert.equal(response.headers.get('x-middleware-next'), '1', `${method} ${url}`);
      assert.match(response.headers.get('cache-control'), /no-store/);
    }
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) assert.equal(middleware(request(url, method)).status, 403, `${method} ${url}`);
    assert.equal(middleware(request(url, 'POST', {'next-action':'action-id'})).status, 403);
  }
  for (const url of [
    '/mobile-public/index.html', '/mobile-public/script.js', '/mobile-public/nested/photo.webp',
    '/mobile-public/%2fapi%2fcron%2fdaily-job-summary', '/mobile-public/../api/cron/daily-job-summary',
    '/mobile-public/%2e%2e/api/cron/daily-job-summary',
    '/orange-design-preview/', '/orange-design-preview/assets/other.woff',
    '/orange-design-preview/assets/../../../api/cron/daily-job-summary',
    '/api/verification-documents/document.webp', '/api/messages/attachments/photo.webp',
    '/api/customer/payments/download?format=pdf', '/api/transporter/proceeds/export?format=pdf',
    '/transporter/profile/unknown', '/transporter/profile/qa-transporter-a/extra',
  ]) assert.equal(middleware(request(url)).status, 403, url);
  for (const url of ['/api/account/close', '/api/account/deletion-status', '/api/cron/account-erasure-storage']) {
    for (const method of ['GET', 'HEAD', 'POST', 'DELETE']) {
      assert.equal(middleware(request(url, method)).status, 403, method + ' ' + url);
    }
  }
  for(const url of ['/api/jobs/cancel','/api/bookings/status']) {
    assert.equal(middleware(request(url,'PATCH')).status,403,url);
  }
});

test('QA availability reads retain account scoping without any expiry, payment reconciliation or notifications', async () => {
  configure();
  const calls = {pending:0,reads:0,transactions:0,locks:0,expiry:0,reconcile:0,scheduled:0,notifications:0};
  let role = 'CUSTOMER';
  const load = loader({
    'next/server': {...require('next/server'), after: callback => {calls.scheduled++; callback();}},
    '@/lib/auth': {currentUser:async()=>({id:role==='CUSTOMER'?'qa-customer-a':'qa-transporter-a',role})},
    '@/lib/prisma': {prisma:{
      availabilityRequest:{findMany:async args=>{
        const owner=role==='CUSTOMER'?{customerId:'qa-customer-a'}:{transporterId:'qa-transporter-a'};
        for(const [key,value] of Object.entries(owner)) assert.equal(args.where[key],value);
        if(args.select){calls.pending++;return[{id:'qa-request',jobId:'qa-job',status:'PENDING',paymentEnvironment:null}];}
        calls.reads++;assert.ok(args.include.job);return[];
      }},
      user:{findMany:async()=>[]},
      $transaction:async callback=>{calls.transactions++;await callback({});},
    }},
    '@/lib/booking-authorisation': {reconcileRequest:async()=>{calls.reconcile++;return{status:'EXPIRED'};}},
    '@/lib/availability': {lockJob:async()=>{calls.locks++;},closeExpired:async()=>{calls.expiry++;}},
    '@/lib/booking-authorisation-provider': {paymentEnvironment:()=> 'test'},
    '@/lib/availability-notifications': {notifyAvailability:async()=>{calls.notifications++;}},
    '@/lib/price-visibility': {availabilityForAccount:value=>value},
  });
  const route=load('src/app/api/availability/route.ts');
  assert.equal((await route.GET()).status,200);
  role='TRANSPORTER';assert.equal((await route.GET()).status,200);
  assert.deepEqual(calls,{pending:0,reads:2,transactions:0,locks:0,expiry:0,reconcile:0,scheduled:0,notifications:0});
  delete process.env.MOBILE_QA_MODE;process.env.NEXT_PUBLIC_APP_URL='https://moveamotor.co.uk';
  assert.equal((await route.GET()).status,200);
  assert.deepEqual(calls,{pending:1,reads:3,transactions:1,locks:1,expiry:1,reconcile:1,scheduled:1,notifications:1});
});

test('wrong hosts, forwarded spoofing, missing flags and unsafe database bindings are refused', () => {
  configure();
  const {middleware} = loader()('middleware.ts');
  for (const url of ['https://moveamotor.co.uk/api/mobile/login','https://preview.vercel.app/api/mobile/overview','http://qa.moveamotor.co.uk/account']) {
    assert.equal(middleware(new NextRequest(url,{headers:{host:new URL(url).host}})).status,503);
  }
  assert.equal(middleware(request('/account','GET',{'x-forwarded-host':'moveamotor.co.uk'})).status,503);
  assert.equal(middleware(request('/account','GET',{'x-forwarded-proto':'http'})).status,503);
  for (const ref of ['srqhjgrhgyyfdaxckjum','yozbuuvebzxitoqrvyer','gviakvzdhchwqbrqcpks']) {
    process.env.MOBILE_QA_DATABASE_PROJECT=ref;
    process.env.POSTGRES_PRISMA_URL=`postgresql://postgres:placeholder@db.${ref}.supabase.co/postgres`;
    assert.equal(middleware(request('/api/mobile/overview')).status,503);
  }
  configure(); process.env.POSTGRES_PRISMA_URL='postgresql://postgres:placeholder@db.otherproject.supabase.co/postgres';
  assert.equal(middleware(request('/account')).status,503);
  configure(); process.env.MOBILE_QA_MODE='false';
  assert.equal(middleware(request('/account')).status,503);
});

test('flag off preserves ordinary middleware and database behavior', () => {
  delete process.env.MOBILE_QA_MODE;
  process.env.NEXT_PUBLIC_APP_URL='https://moveamotor.co.uk';
  const load=loader(); const {middleware}=load('middleware.ts');
  for (const path of ['/api/auth/register','/api/stripe/webhook','/customer']) {
    assert.equal(middleware(new NextRequest('https://moveamotor.co.uk'+path,{method:'POST',headers:{host:'moveamotor.co.uk'}})).headers.get('x-middleware-next'),'1');
  }
  assert.equal(middleware(new NextRequest('https://moveamotor.co.uk/_next/image?url=x')).headers.get('Content-Security-Policy'),null);
  const db=load('src/lib/mobile-qa-database.ts');
  assert.doesNotThrow(()=>db.assertMobileQaDatabaseOperation('User','deleteMany',{},new Headers()));
});

test('server database guard prevents middleware bypass and permits only fixture sessions/password updates', () => {
  configure();
  const {assertMobileQaDatabaseOperation:guard}=loader()('src/lib/mobile-qa-database.ts');
  const headers=new Headers({host});
  const allowed=[['User','findUnique',{where:{id:'qa-customer-a'}}],['Session','create',{data:{userId:'qa-customer-a',tokenHash:'a'.repeat(64),expiresAt:new Date()}}],['Session','deleteMany',{where:{tokenHash:'a'.repeat(64)}}],['Session','deleteMany',{where:{userId:'qa-customer-a'}}],['User','update',{where:{id:'qa-customer-a'},data:{passwordHash:'$2b$12$'+'a'.repeat(53)}}],[undefined,'$queryRawUnsafe',['SELECT "id" FROM "Booking" WHERE "customerId"=$1','qa-customer-a']]];
  for(const args of allowed) assert.doesNotThrow(()=>guard(...args,headers));
  const denied=[['User','create',{data:{email:'real@example.com'}}],['User','update',{where:{id:'qa-customer-a'},data:{email:'real@example.com'}}],['User','update',{where:{id:'production-user'},data:{passwordHash:'$2b$12$'+'a'.repeat(53)}}],['Session','create',{data:{userId:'production-user',tokenHash:'a'.repeat(64),expiresAt:new Date()}}],['Session','deleteMany',{}],['Booking','update',{where:{id:'fixture'},data:{status:'DELIVERED'}}],['Notification','create',{}],[undefined,'$executeRawUnsafe',['CREATE TABLE unexpected(id text)']],[undefined,'$queryRawUnsafe',['WITH changed AS (DELETE FROM "User" RETURNING *) SELECT * FROM changed']],[undefined,'$queryRawUnsafe',['SELECT 1; DELETE FROM "User"']],[undefined,'$queryRawUnsafe',["SELECT pg_notify('channel','data')"]]];
  for(const args of denied) assert.throws(()=>guard(...args,headers),/disabled/);
  for(const sql of ["SELECT set_config('role','other',false)",'SELECT public.custom_mutation()', 'SELECT "custom_mutation"()', 'SELECT pg_catalog.lo_import($1)']) {
    assert.throws(()=>guard(undefined,'$queryRawUnsafe',[sql],headers),/disabled/);
  }
  assert.throws(()=>guard('User','findMany',{},new Headers({host:'moveamotor.co.uk'})),/approved test host/);
  assert.throws(()=>guard('User','findMany',{},new Headers()),/approved test host/);
});

test('the shared reviewer passwords are fixed and other QA fixtures keep password changes', async () => {
  configure();
  const project = 'yfgalazccebwspcnprig';
  Object.assign(process.env, {
    MOBILE_QA_DATABASE_PROJECT: project,
    POSTGRES_PRISMA_URL: `postgresql://postgres:placeholder@db.${project}.supabase.co/db`,
    VERCEL_ENV: 'preview',
    VERCEL_PROJECT_ID: 'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK',
  });
  const update = id => ({where:{id},data:{passwordHash:'$2b$12$'+'a'.repeat(53)}});
  let id;
  const load = loader({'@/lib/auth': {currentUser:async () => ({id})}, '@/lib/prisma': {prisma:{}}});
  const {mobileQaQueryAllowed} = load('src/lib/mobile-qa-database.ts');
  const {PUT} = load('src/app/api/account/password/route.ts');
  for (id of ['qa-customer-a', 'qa-transporter-a']) {
    assert.equal((await PUT(request('/api/account/password','PUT'))).status,403);
    assert.equal(mobileQaQueryAllowed('User','update',update(id)),false);
  }
  for (id of ['qa-customer-b', 'qa-transporter-b']) {
    assert.equal((await PUT(request('/api/account/password','PUT'))).status,400, 'normal form validation runs');
    assert.equal(mobileQaQueryAllowed('User','update',update(id)),true);
  }
});

test('the actual parameterized login rate limiter is the only permitted raw write', async () => {
  configure(); const headers=new Headers({host}); const guard=loader()('src/lib/mobile-qa-database.ts').assertMobileQaDatabaseOperation;
  let calls=0;
  const load=loader({'@/lib/prisma':{prisma:{$queryRaw:async(...args)=>{guard(undefined,'$queryRaw',args,headers);calls++;return[{count:1,retryAfterSeconds:900}];}}}});
  const rate=load('src/lib/mobile-rate-limit.ts');
  assert.equal((await rate.checkMobileIpLimit(request('/api/mobile/login','POST'))).allowed,true);
  assert.equal((await rate.checkMobileAccountLimit('customer.a@example.invalid')).allowed,true);
  assert.equal(calls,2);
});

test('Prisma integration executes the server guard before forwarding a query', async () => {
  configure(); let extension; let forwarded=0;
  const previous=globalThis.prisma; delete globalThis.prisma;
  class PrismaClient { $extends(value){extension=value;return this;} }
  try {
    loader({'@prisma/client':{PrismaClient},'next/headers':{headers:async()=>new Headers({host})}})('src/lib/prisma.ts');
    await assert.rejects(extension.query.$allOperations({model:'Booking',operation:'update',args:{},query:async()=>{forwarded++;}}),/disabled/);
    assert.equal(forwarded,0);
    await extension.query.$allOperations({model:'Booking',operation:'findMany',args:{},query:async()=>{forwarded++;return[];}});
    assert.equal(forwarded,1);
  } finally {if(previous)globalThis.prisma=previous;else delete globalThis.prisma;}
});

test('email, payments, storage downloads/uploads/signing and public storage URLs remain disabled despite credentials', async () => {
  configure(); Object.assign(process.env,{VERCEL_ENV:'preview',RESEND_API_KEY:'placeholder',TRANSACTIONAL_EMAILS_ENABLED:'true',STRIPE_SECRET_KEY:'rk_test_placeholder',STRIPE_CONNECT_ENABLED:'true',SUPABASE_URL:'https://storage.invalid',SUPABASE_SERVICE_ROLE_KEY:'placeholder'});
  const original=globalThis.fetch; let calls=0;globalThis.fetch=async()=>{calls++;throw Error('Network must remain unused');};
  try {
    const load=loader(); const email=load('src/lib/email.ts');
    assert.equal(email.transactionalNotificationsEnabled(),false);
    assert.equal((await email.sendTransactionalEmail({to:'customer.a@example.invalid',subject:'test',heading:'test',body:'test'})).sent,false);
    assert.equal((await load('src/lib/contact-enquiry.ts').sendContactEnquiry({})).sent,false);
    assert.throws(()=>load('src/lib/booking-authorisation-provider.ts').authorisationProvider(),/disabled/);
    assert.throws(()=>load('src/lib/stripe-connect-provider.ts').connectClient(),/not enabled/);
    const storage=load('src/lib/supabase-storage.ts');
    assert.equal(storage.profileImageUrl('fixture/photo.jpg'),null);
    for(const fn of ['createVerificationUploadUrl','createVerificationDownloadUrl','downloadVerificationFile','downloadEvidenceFile','downloadMessageImage','downloadVehiclePhoto']) await assert.rejects(storage[fn]('fixture/path'),/disabled/);
    await assert.rejects(storage.uploadProfileImage('fixture/path',new File(['fake'],'file.png',{type:'image/png'})),/disabled/);
    assert.throws(()=>load('src/lib/customer-photo-storage.ts').customerPhotoConfig('qa-customer-a'),/disabled/);
    assert.equal(calls,0);
  } finally {globalThis.fetch=original;}
});

test('the shared layout has no phone test banner or device-check link', () => {
  const layout = fs.readFileSync(path.join(root, 'src/app/layout.tsx'), 'utf8');
  assert.doesNotMatch(layout, /MobileQaNotice|MoveAMotor phone test|MoveAMotor test environment|\/qa\/phone-checks/i);
});

test('the direct phone checks page still requires a fixture account on the QA host', async () => {
  configure();
  let user = null;
  let requestHost = host;
  const page = loader({
    'next/headers': {headers: async () => new Headers({host:requestHost})},
    'next/navigation': {notFound() { throw Error('not found'); }},
    '@/lib/auth': {currentUser: async () => user},
    '@/lib/prisma': {prisma:{}},
    './BookingPhotoCheck': () => null,
    './PhoneChecks': () => null,
    './phone-checks.module.css': {},
  })('src/app/qa/phone-checks/page.tsx').default;

  await assert.rejects(page(), /not found/);
  user = {id:'unrelated'};
  await assert.rejects(page(), /not found/);
  user = {id:'qa-customer-a'};
  const html = require('react-dom/server').renderToStaticMarkup(await page());
  assert.match(html, /<h1>Phone checks<\/h1>/);
  requestHost = 'moveamotor.co.uk';
  await assert.rejects(page(), /not found/);
});

test('transporter verification remains readable without notification writes in QA', async () => {
  configure();let notifications=0;
  const verification={id:'fixture-verification',transporterId:'qa-transporter-a',status:'APPROVED',documents:[]};
  const load=loader({'@/lib/prisma':{prisma:{transporterVerification:{findUnique:async()=>verification}}},
    '@/lib/auth':{currentUser:async()=>({id:'qa-transporter-a',role:'TRANSPORTER'})},
    '@/lib/notifications':{},'@/lib/insurance-expiry-notifications':{insuranceStatusForVerification:()=>({state:'MISSING'}),ensureTransporterInsuranceNotification:async()=>{notifications++;}}});
  const route=load('src/app/api/transporter/verification/route.ts');
  const response=await route.GET();assert.equal(response.status,200);assert.equal((await response.json()).id,verification.id);assert.equal(notifications,0);
  delete process.env.MOBILE_QA_MODE;process.env.NEXT_PUBLIC_APP_URL='https://moveamotor.co.uk';
  assert.equal((await route.GET()).status,200);assert.equal(notifications,1);
});

function configureBookingPhoto() {
  configure();
  const {qaEvidence} = loader()('src/lib/mobile-qa-evidence.ts');
  const project = qaEvidence.project;
  Object.assign(process.env, {
    MOBILE_QA_DATABASE_PROJECT:project,
    POSTGRES_PRISMA_URL:`postgresql://postgres:placeholder@db.${project}.supabase.co:5432/postgres`,
    MOBILE_QA_EVIDENCE_STORAGE_URL:`https://${project}.supabase.co`,
    MOBILE_QA_EVIDENCE_STORAGE_KEY:'sb_secret_placeholder',
  });
  return qaEvidence;
}

test('only the configured phone-check object and booking upload reach the QA handlers', () => {
  const fixture = configureBookingPhoto();
  const {middleware} = loader()('middleware.ts');
  const write = '/api/bookings/evidence';
  const read = `/api/evidence/${fixture.id}`;
  const allowed = (route,method) => middleware(request(route,method)).headers.get('x-middleware-next') === '1';
  assert.ok(allowed(write,'POST'));
  assert.ok(allowed(read,'GET'));
  assert.ok(allowed('/payment-return.html','GET'));
  assert.ok(allowed('/payment-return.html','HEAD'));
  for (const [route,method] of [[read,'POST'],[write,'DELETE'],['/api/evidence/other','GET'],
    ['/api/bookings/collection','POST'],['/api/bookings/delivery','POST'],['/payment-return.html','POST']]) {
    assert.equal(allowed(route,method),false);
  }
  assert.equal(middleware(request(write,'POST',{'next-action':'id'})).status,403);
  assert.equal(middleware(request(write,'POST',{origin:'https://outside.invalid'})).status,403);
  process.env.MOBILE_QA_EVIDENCE_STORAGE_URL = 'https://other.invalid';
  assert.equal(allowed(write,'POST'),false);
  assert.equal(allowed(read,'GET'),false);
  configureBookingPhoto();
  delete process.env.MOBILE_QA_EVIDENCE_STORAGE_KEY;
  assert.equal(allowed(write,'POST'),false);
});

test('QA evidence metadata permits only replacement of the same owned collection slot', () => {
  const slot = configureBookingPhoto();
  const {mobileQaQueryAllowed} = loader()('src/lib/mobile-qa-database.ts');
  const create = {id:slot.id,bookingId:slot.bookingId,uploaderId:slot.uploaderId,type:slot.type,imageUrl:slot.path,note:'First device'};
  const args = {where:{id:slot.id},create,update:{note:create.note}};
  const allow = (operation,args) => Boolean(mobileQaQueryAllowed('Evidence',operation,args));
  assert.ok(allow('upsert',args));
  for (const change of [{bookingId:'qa-booking-active-b'},{id:'another'},{uploaderId:'qa-transporter-b'},
    {imageUrl:'other'},{type:'DELIVERY'},{createdAt:new Date()},{note:'__POC_SIGNATURE__'}]) {
    assert.equal(allow('upsert',{...args,create:{...create,...change}}),false);
  }
  for (const operation of ['delete','create','update','updateMany']) assert.equal(allow(operation,args),false);
  assert.equal(allow('upsert',{...args,update:{note:create.note,imageUrl:'other'}}),false);
  assert.equal(allow('upsert',{...args,where:{id:'elsewhere'}}),false);
  assert.equal(allow('upsert',{...args,include:{booking:true}}),false);
});

test('QA upload checks bucket privacy first and only contacts the dedicated storage origin', async () => {
  const slot = configureBookingPhoto();
  const storage = loader()('src/lib/supabase-storage.ts');
  const originalFetch = globalThis.fetch;
  const requests = [];
  let publicBucket = true;
  globalThis.fetch = async (url,opts) => {
    requests.push({url,opts});
    if (url.endsWith('/bucket/delivery-evidence')) return Response.json({id:'delivery-evidence',public:publicBucket});
    return new Response(null,{status:200});
  };
  try {
    const file = new File(['fixture'],'test.png',{type:'image/png'});
    await assert.rejects(storage.uploadEvidenceFile(slot.path,file),/Private QA evidence bucket/);
    assert.equal(requests.length,1);
    publicBucket = false;
    await storage.uploadEvidenceFile(slot.path,file);
    const upload = requests[2];
    assert.equal(upload.url,`${process.env.MOBILE_QA_EVIDENCE_STORAGE_URL}/storage/v1/object/delivery-evidence/${slot.path}`);
    assert.equal(upload.opts.headers['x-upsert'],'true');
    assert.equal(upload.opts.headers.apikey,'sb_secret_placeholder');
    assert.equal(upload.opts.headers.Authorization,undefined);
    await storage.downloadEvidenceFile(slot.path);
    assert.ok(requests.at(-1).url.endsWith(`/object/authenticated/delivery-evidence/${slot.path}`));
    const calls = requests.length;
    await assert.rejects(storage.uploadEvidenceFile('other',file),/disabled/);
    await assert.rejects(storage.downloadEvidenceFile('other'),/disabled/);
    await assert.rejects(storage.uploadMessageImage(slot.path,file),/disabled/);
    await assert.rejects(storage.removeStorageObjects('delivery-evidence',[slot.path]),/disabled/);
    assert.equal(requests.length,calls);
  } finally {globalThis.fetch=originalFetch;}
});

test('a pre-existing photo ID on another booking never reaches storage', async () => {
  const slot = configureBookingPhoto();
  let uploads=0;
  const route = loader({
    '@/lib/auth':{currentUser:async()=>({id:slot.uploaderId,role:'TRANSPORTER'})},
    '@/lib/prisma':{prisma:{booking:{findFirst:async()=>({id:slot.bookingId})},
      $transaction:fn=>fn({evidence:{upsert:async({create})=>({...create,bookingId:'qa-booking-active-b'})}})}},
    '@/lib/supabase-storage':{validateEvidenceFile:async()=>({ok:true,extension:'png'}),uploadEvidenceFile:async()=>{uploads++;}},
  })('src/app/api/bookings/evidence/route.ts');
  const form = new FormData();
  form.set('bookingId',slot.bookingId);
  form.set('type',slot.type);
  form.set('file',new File(['photo'],'check.png',{type:'image/png'}));
  const originalError=console.error;
  try {
    console.error=()=>{};
    const result = await route.POST(new Request(origin+'/api/bookings/evidence',{method:'POST',headers:{host},body:form}));
    assert.equal(result.status,500);
    assert.equal(uploads,0);
  } finally {console.error=originalError;}
});

test('Prisma passes generated review jobs, quotes and the parameterised vehicle type to the write guard', async () => {
  const {PrismaClient}=require('@prisma/client');
  const load=loader();
  const {newReviewId,reviewCustomerId,reviewTransporterId}=load('src/lib/mobile-qa-review.ts');
  const {reviewMarketWriteAllowed}=load('src/lib/mobile-qa-review-market.ts');
  const accepted=[];
  const client=new PrismaClient({datasources:{db:{url:'postgresql://user:placeholder@localhost:1/unused'}}});
  const db=client.$extends({query:{$allOperations:async ({model,operation,args})=>{
    assert.equal(reviewMarketWriteAllowed(model,operation,args),true,`${model||'raw'}/${operation}`);
    accepted.push(operation);
    return model?{id:args.data.id}:1;
  }}});
  try{
    const id=newReviewId('job');
    const job=await db.transportJob.create({data:{id,customerId:reviewCustomerId,collection:'Test collection',delivery:'Test delivery',
      vehicleMake:'QA',vehicleModel:'Van',vehiclePhotoPath:null,running:true,transportType:'ANY',collectionDate:new Date(),
      collectionFrom:'09:00',collectionUntil:'17:00',registration:undefined}});
    await db.$executeRaw`UPDATE "TransportJob" SET "vehicleType"=${'Van'} WHERE "id"=${job.id}`;
    await db.quote.create({data:{id:newReviewId('quote'),jobId:id,transporterId:reviewTransporterId,message:undefined,
      pricePence:12500,expiresAt:null,proposedCollectionDate:null,proposedCollectionFrom:null,proposedCollectionUntil:null,dateNegotiationStatus:'ORIGINAL'}});
    assert.deepEqual(accepted,['create','$executeRaw','create']);
  }finally{await client.$disconnect();}
});

test('review address lookup resolves only sample addresses and never calls the address provider', async () => {
  configure();
  const reviewProject='yfgalazccebwspcnprig';
  Object.assign(process.env,{
    MOBILE_QA_DATABASE_PROJECT:reviewProject,
    POSTGRES_PRISMA_URL:`postgresql://postgres:placeholder@db.${reviewProject}.supabase.co:5432/postgres`,
    VERCEL_ENV:'preview', VERCEL_PROJECT_ID:'prj_r6hYskvSE7iFNJL5c0F7Xxbl0zVK', IDEAL_POSTCODES_API_KEY:'unused'
  });
  let user = {id:'qa-customer-a',role:'CUSTOMER'};
  const load = loader({'./auth':{currentUser:async () => user}});
  const search = load('src/app/api/address/search/route.ts').GET;
  const resolve = load('src/app/api/address/resolve/route.ts').GET;
  const original = globalThis.fetch;
  globalThis.fetch = async () => {throw new Error('Unexpected address provider call')};
  try {
    const matches = await (await search(request('/api/address/search?q=Bristol'))).json();
    assert.equal(matches.hits.length, 1);
    const address = await (await resolve(request('/api/address/resolve?id='+matches.hits[0].id))).json();
    assert.match(address.address, /Fictional.*Bristol/);
    assert.deepEqual(await (await search(request('/api/address/search?q=unlisted'))).json(),{hits:[]});
    assert.equal((await resolve(request('/api/address/resolve?id=external'))).status,404);
    user = {id:'qa-customer-b',role:'CUSTOMER'};
    assert.equal((await search(request('/api/address/search?q=Bristol'))).status,403);
  } finally {globalThis.fetch=original}
});

test('reviews may only be saved for the two reviewers and a generated booking', () => {
  const allowed = loader()('src/lib/mobile-qa-review-extras.ts').mobileQaReviewExtrasWriteAllowed;
  const {newReviewId} = loader()('src/lib/mobile-qa-review.ts');
  const data = {bookingId:newReviewId('booking'),customerId:'qa-customer-a',transporterId:'qa-transporter-a',rating:5,verified:true};
  for (const update of [{},{body:'Good fictional delivery'}]) assert.ok(allowed('Review','create',{data:{...data,...update}}));
  for (const update of [{customerId:'qa-customer-b'},{bookingId:'original-booking'},{rating:6},{verified:false},{moderationStatus:'HIDDEN'}]) {
    assert.equal(allowed('Review','create',{data:{...data,...update}}),false);
  }
});
