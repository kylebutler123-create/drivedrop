// Offline tests. All credentials, network responses, numbers and records are fixtures.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const swc=require('next/dist/build/swc')

function fixture(){
 const sent=[],errors=[],claims=new Map()
 const env={VERCEL_ENV:'production',MOVEAMOTOR_SMS_ENABLED:'true',PURESMS_API_KEY:'fixture-only'}
 const customer={id:'test',role:'CUSTOMER',accountStatus:'ACTIVE',phone:'07701 123456',verifiedMobile:'+447701123456',marketProfile:null,
   email:'customer@example.co.uk',emailVerifiedAt:new Date(),createdAt:new Date('2026-12-25T12:00:00Z')}
 const job={status:'QUOTED',customer,collectionDate:new Date(),transportType:'OPEN'}
 const quote={status:'PENDING',job,createdAt:new Date(),transporterId:'carrier',transporter:{accountStatus:'ACTIVE'}}
 const state={quote,job,customer,env,errors,sent,blocked:false,status:200}
 const fetch=async (url,opts)=>{
  sent.push({url,...opts,body:JSON.parse(opts.body)})
  if(!state.status)throw Error('secret-provider-error')
  return Response.json({id:'test-id'},{status:state.status})
 }
 const prisma={
  quote:{findUnique:async()=>quote},
  messageBlock:{findFirst:async()=>state.blocked?{blockerId:'test'}:null},
  $queryRaw:async (strings,key,pattern,number)=>{
   if(strings[0].includes('AS owner')){
    if(state.lookupFailed)throw Error('query unavailable')
    const matches=value=>new RegExp(pattern).test(value.replace(/[ ()-]/g,''))
    if(key!==customer.id||!matches(customer.phone)||state.otherVerified===number||
       (state.otherPhone&&matches(state.otherPhone)))return []
    return [{ok:1}]
   }
   const count=(claims.get(key)||0)+1
   claims.set(key,count)
   return [{count,retryAfterSeconds:900}]
  }
 }
 function load(file,mocks){
  const filename=path.resolve(__dirname,'../src/lib',file+'.ts')
  const {code}=swc.transformSync(fs.readFileSync(filename,'utf8'),{filename,jsc:{parser:{syntax:'typescript'},target:'es2022'},module:{type:'commonjs'}})
  const exports={}
  const log=(...args)=>errors.push(args.join(' '))
  new Function('exports','require','fetch','process','console',code)(exports,id=>mocks[id]||require(id),fetch,{env},{error:log,warn:log})
  return exports
 }
 const events=[]
 const mobile=load('uk-mobile',{})
 prisma.$transaction=fn=>fn(prisma)
 prisma.smsDispatch={findMany:async()=>events,updateMany:async()=>{},create:async({data})=>{events.push(data);return {id:'event'}},update:async()=>{}}
 const dispatch=load('sms',{'./prisma':{prisma},'./uk-mobile':mobile,'./email':{}})
 const limits=load('mobile-rate-limit',{'@/lib/prisma':{prisma}})
 const sms=load('quote-texts',{'./sms':dispatch,'./uk-mobile':mobile,'./prisma':{prisma},'./mobile-rate-limit':limits,
  './job-expiry':{collectionDateCutoff:()=>new Date(Date.now()-86400000)},'./seo':{SITE_URL:'https://moveamotor.co.uk'}})
 return {...sms,state,events,usage:dispatch.smsUsage}
}

test('UK mobile formatting excludes landlines, personal numbers, islands and overseas numbers',()=>{
 const {ukMobile}=fixture()
 for(const phone of ['07701 123456','+44 (0)7701 123456','00447701123456','447701123456'])assert.equal(ukMobile(phone),'+447701123456')
 for(const phone of [null,'','+1 202 555 0144','07012345678','07612345678','07911123456','02079460000','07701 123456 ext 3','07701','07700900001'])assert.equal(ukMobile(phone),null)
})
test('one private, single-part text even with concurrent callbacks',async()=>{
 const {state,notifyNewQuote,quoteTextPreference}=fixture()
 assert.deepEqual(await quoteTextPreference(state.customer),{enabled:true,mobile:true})
 assert.equal(await quoteTextPreference({...state.customer,role:'TRANSPORTER'}),undefined)
 await Promise.all([notifyNewQuote('same'),notifyNewQuote('same')])
 assert.equal(state.sent.length,1)
 const {url,body,headers,redirect}=state.sent[0]
 assert.equal(url,'https://connect-api.divergent.cloud/sms/send')
 assert.equal(headers['X-Api-Key'],'fixture-only')
 assert.equal(redirect,'error')
 assert.equal(body.sender,'MoveAMotor')
 assert.equal(body.recipient,'+447701123456')
 assert.equal(body.kind,'Transactional')
 assert.equal(body.enableLinkShortening,false)
 assert.equal(body.messageLink.include,false)
 assert.equal(body.content,'MoveAMotor - You have a new transport quote. View it at https://moveamotor.co.uk/messages or turn off quote texts in Account.')
 assert.match(body.content,/https:\/\/moveamotor\.co\.uk\/messages\b/)
 assert.match(body.content,/^[a-zA-Z0-9 .:/-]{1,160}$/)
 assert(!body.content.includes('07701'))
 assert.deepEqual(state.errors,[])
})
test('a new scrap offer sends one private alert and uses the shared quote allowance',async()=>{
 const {state,notifyNewQuote,events,usage}=fixture()
 state.job.transportType='SCRAP'
 await Promise.all([notifyNewQuote('offer1'),notifyNewQuote('offer1')])
 assert.equal(state.sent.length,1)
 const {body}=state.sent[0]
 assert.equal(body.recipient,state.customer.verifiedMobile)
 assert.equal(body.kind,'Transactional')
 assert.equal(body.content,'MoveAMotor - You have a new offer for your scrap vehicle. View it at https://moveamotor.co.uk/messages or turn off alerts in Account.')
 assert.match(body.content,/^[a-zA-Z0-9 .:/-]{1,160}$/)
 assert.equal(events[0].purpose,'quotes')
 assert.equal((await usage()).maxCost,10.08)
 assert.deepEqual(state.errors,[])
})
test('an exhausted monthly quote allowance covers scrap offers and transport quotes',async()=>{
 const {state,notifyNewQuote,events}=fixture()
 for(let i=0;i<100;i++)events.push({purpose:'quotes',state:'accepted',createdAt:new Date()})
 for(const kind of ['SCRAP','OPEN']){
  state.job.transportType=kind
  await notifyNewQuote(kind)
 }
 assert.equal(state.sent.length,0)
 assert.equal(events.length,100)
})
test('no texts outside production, when disabled, or without an API key',async()=>{
 for(const flags of [{VERCEL_ENV:'preview'},{VERCEL_ENV:'development'},{MOVEAMOTOR_SMS_ENABLED:'false'},{PURESMS_API_KEY:' '}]){
  const {notifyNewQuote,state,quoteTextPreference}=fixture()
  Object.assign(state.env,flags)
  assert.equal(await quoteTextPreference(state.customer),undefined)
  await notifyNewQuote('new')
  assert.equal(state.sent.length,0)
 }
})
test('respects current customer, quote, listing and block status',async()=>{
 for(const kind of ['OPEN','SCRAP'])for(const change of [
  s=>s.customer.marketProfile={quoteTexts:false},s=>s.customer.accountStatus='SUSPENDED',
  s=>s.customer.verifiedMobile=null,s=>s.customer.verifiedMobile='+447701123450',s=>s.customer.phone='02079460000',s=>s.quote.status='WITHDRAWN',
  s=>s.quote.expiresAt=new Date(0),s=>s.quote.createdAt=new Date(0),
  s=>s.quote.transporter.accountStatus='SUSPENDED',s=>s.quote.transporter.workRestricted=true,
  s=>s.job.marketHidden=true,s=>s.job.windowEnd=new Date(0),s=>s.job.status='CANCELLED',
  s=>s.blocked=true,
 ]){
  const {notifyNewQuote,state}=fixture()
  state.job.transportType=kind
  change(state)
  await notifyNewQuote('new')
  assert.equal(state.sent.length,0,String(change))
  assert.deepEqual(state.errors,[])
 }
})
test('provider failures stay private and never trigger a second paid attempt',async()=>{
 for(const status of [503,0]){
  const {notifyNewQuote,state}=fixture()
  state.status=status
  await notifyNewQuote('same')
  await notifyNewQuote('same')
  assert.equal(state.sent.length,1)
  assert.equal(state.errors.length,1)
  assert.doesNotMatch(state.errors.join(' '),/fixture-only|secret-provider-error|7701123456/)
 }
})
test('shared per-mobile burst protection spans accounts and different number formats',async()=>{
 const {notifyNewQuote,state}=fixture()
 for(let n=0;n<21;n++){
  state.job.transportType=n%2?'SCRAP':'OPEN'
  state.customer.id='customer'+n
  state.customer.phone=n%2?'07701 123456':'+447701123456'
  await notifyNewQuote('new'+n)
 }
 assert.equal(state.sent.length,20)
 state.customer.phone='07701 654321'
 state.customer.verifiedMobile='+447701654321'
 await notifyNewQuote('another')
 assert.equal(state.sent.length,20,'daily quote allowance is shared across numbers')
})
function earlierCustomer(){
 const f=fixture()
 Object.assign(f.state.customer,{verifiedMobile:null,createdAt:new Date('2026-12-19T00:00:00Z')})
 return f
}

test('earlier customers get one alert per new quote or scrap offer with no change to verification',async()=>{
 const {state,notifyNewQuote,quoteTextPreference,events,usage}=earlierCustomer()
 const before=JSON.stringify(state.customer)
 assert.deepEqual(await quoteTextPreference(state.customer),{enabled:true,mobile:false,savedMobile:true})
 assert.equal(state.sent.length,0)
 for(const kind of ['OPEN','SCRAP']){
  state.job.transportType=kind
  await Promise.all([notifyNewQuote(kind),notifyNewQuote(kind)])
 }
 assert.equal(state.sent.length,2)
 assert.match(state.sent[0].body.content,/new transport quote/)
 assert.match(state.sent[1].body.content,/new offer for your scrap vehicle/)
 assert(state.sent.every(m=>m.body.recipient==='+447701123456' && m.body.kind==='Transactional' &&
  !m.body.content.includes('customer@') && m.body.content.length<=160))
 assert.equal(JSON.stringify(state.customer),before)
 assert.equal(events.filter(e=>e.purpose==='quotes').length,2)
 assert.equal((await usage()).maxCost,10.08)
 assert.deepEqual(state.errors,[])
})

test('saved number and opt-out rechecked on each quote, with no repeat of earlier alerts',async()=>{
 const {state,notifyNewQuote,quoteTextPreference}=earlierCustomer()
 state.customer.marketProfile={quoteTexts:false}
 assert.deepEqual(await quoteTextPreference(state.customer),{enabled:false,mobile:false,savedMobile:true})
 await notifyNewQuote('opted-out')
 state.customer.marketProfile={quoteTexts:true}
 state.customer.phone='+44 (0)7701 654321'
 state.quote.createdAt=new Date(Date.now()-86400000)
 await notifyNewQuote('old')
 state.quote.createdAt=new Date()
 await notifyNewQuote('next')
 assert.equal(state.sent.length,1)
 assert.equal(state.sent[0].body.recipient,'+447701654321')
})

test('unverified phones require a unique UK number on an eligible earlier account',async()=>{
 for(const change of [
  s=>s.customer.createdAt=new Date('2026-12-24T05:08:37.429Z'),
  s=>s.customer.createdAt=new Date('2026-12-25T00:00:00Z'),
  s=>s.customer.createdAt=undefined,
  s=>s.customer.emailVerifiedAt=null,
  s=>s.customer.email='test@example.invalid',
  s=>s.customer.phone=null,
  s=>s.customer.phone='07012345678',
  s=>s.customer.verifiedMobile='+447701123450',
  s=>s.customer.role='TRANSPORTER',
  s=>s.customer.accountStatus='SUSPENDED',
  s=>s.otherPhone='0044 7701 123456',
  s=>s.otherVerified='+447701123456',
  s=>s.lookupFailed=true,
  s=>s.env.VERCEL_ENV='preview'
 ]){
  const {state,notifyNewQuote,quoteTextPreference,events}=earlierCustomer()
  change(state)
  assert(!((await quoteTextPreference(state.customer))?.savedMobile),String(change))
  await notifyNewQuote('new')
  state.job.transportType='SCRAP'
  await notifyNewQuote('scrap')
  assert.equal(events.length,0,String(change))
  assert.equal(state.sent.length,0,String(change))
 }
})

test('prior accounts keep block, withdrawal, quota and global budget protections',async()=>{
 for(const change of [
  ({state})=>state.blocked=true,
  ({state})=>state.job.marketHidden=true,
  ({state})=>state.quote.status='WITHDRAWN',
  ({state})=>state.quote.transporter.workRestricted=true,
  ({events})=>{for(let i=0;i<20;i++)events.push({purpose:'quotes',state:'accepted',createdAt:new Date()})},
  ({events})=>{for(let i=0;i<300;i++)events.push({purpose:'registration',state:'accepted',createdAt:new Date(Date.now()-86400000)})}
 ]){
  const f=earlierCustomer()
  change(f)
  await f.notifyNewQuote('transport')
  f.state.job.transportType='SCRAP'
  await f.notifyNewQuote('offer')
  assert.equal(f.state.sent.length,0,String(change))
 }
})
