// node scripts/check-website-analytics.cjs (Node 24+, no live DB or network).
const {stripTypeScriptTypes}=require('node:module')
const {readFileSync}=require('node:fs')
const {createHash,randomUUID}=require('node:crypto')
const assert=require('node:assert/strict')
const {z}=require('zod')
const source=path=>stripTypeScriptTypes(readFileSync('src/'+path+'.ts','utf8')).replace(/^import .*$/gm,'').replaceAll('export ','')
const inserted=[]
const prisma={
  $executeRaw:async(_, ...values)=>inserted.push(values),
  $queryRaw:async(parts,...params)=>{
    const sql=parts.join('?')
    if(sql.includes('reporting'))return [{since:'2026-12-01 00:00'}]
    if(sql.includes('public."User"'))return [{customers:3,transporters:4}]
    return [
      {page:null,device:null,period:null,slot:null,source:null,views:4,visitors:2},
      {page:'jobs',views:4,visitors:2},{source:'Google Search',views:4,visitors:2},
      {slot:'jobs',brand:'Test',seen:2,clicks:1},{period:'01',views:4,visitors:2}
    ]
  }
}
const env={VERCEL_ENV:'production'}
const placements=async()=>({jobs:{brand:'Test'}})
const {recordAudience,audienceReport}=Function('process','prisma','z','createHash','readPlacements',
 source('lib/website-analytics')+'\nreturn {recordAudience,audienceReport}')({env},prisma,z,createHash,placements)
const base='https://moveamotor.co.uk'
const req=(origin=base,agent='Mozilla')=>new Request(base+'/api/market',{headers:{origin,'user-agent':agent}})
const sample={action:'audience',visitor:randomUUID(),view:randomUUID(),source:'Google Search',device:'Mobile',page:'start',kind:'page'}
const admin={role:'ADMIN',email:'internal@localhost'}
const customer={role:'CUSTOMER',email:'person@localhost'}
const transporter={role:'TRANSPORTER',email:'business@localhost'}
let user=null
const {GET}=Function('currentUser','audienceReport',source('app/api/market/route')+'\nreturn {GET}')(async()=>user,audienceReport)
async function tests(){
  for(const u of [null,customer,transporter]){
    user=u
    assert.equal((await GET(new Request(base+'/api/market?audience=7'))).status,403)
  }
  user=admin
  assert.equal((await GET(new Request(base+'/api/market?audience=8'))).status,400)
  for(const days of [1,7,30]){
    const out=await GET(new Request(base+'/api/market?audience='+days))
    assert.match(out.headers.get('cache-control'),/no-store/)
    const data=await out.json()
    assert.equal(data.views,4)
    assert.equal(data.pages[0].label,'Available jobs')
    assert.equal(data.adverts[0].seen,2)
    assert.equal(data.transporters,4)
    assert.equal(Date.parse(data.today)-Date.parse(data.from),86400000*(days-1))
  }
  env.VERCEL_ENV='preview'
  await recordAudience(req(),null,sample)
  env.VERCEL_ENV='production'
  await recordAudience(req('https://example.test'),null,sample)
  await recordAudience(req(base,'Googlebot'),null,sample)
  await recordAudience(req(),admin,sample)
  await recordAudience(req(),{role:'CUSTOMER',email:'test@example.test'},sample)
  for(const extra of [{page:'admin'},{url:'private'},{device:'iphone'},{source:'http://referrer'},{page:'jobs'},{visitor:'invalid'},{kind:'seen',brand:'Test',slot:'jobs'}])
    await recordAudience(req(),customer,{...sample,...extra})
  const impression={...sample,kind:'seen',page:'jobs',slot:'jobs',brand:'Test'}
  await recordAudience(req(),transporter,{...impression,brand:'Old'})
  assert.equal(inserted.length,0)
  await recordAudience(req(),null,sample)
  await recordAudience(req(),transporter,impression)
  await recordAudience(req(),transporter,{...impression,kind:'click'})
  assert.deepEqual(inserted.map(r=>r[2]),['page','seen','click'])
  assert(!JSON.stringify(inserted).includes(sample.visitor))
  console.log('PASS report permissions, date ranges, registration totals, privacy filters and live placements')
}
tests().catch(err=>{console.error(err);process.exitCode=1})
