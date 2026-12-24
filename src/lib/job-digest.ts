import {createHash,randomUUID} from 'node:crypto'
import type {Prisma,TransporterSummary} from '@prisma/client'
import {z} from 'zod'
import {prisma} from './prisma'
import {ensure} from './market-problem'
import {collectionDateCutoff} from './job-expiry'
import {declarationVersion} from './transporter-declaration'
import {sendTransactionalEmailBatch,transactionalNotificationsEnabled} from './email'
import {digestMessage,jobInfo} from './daily-job-email'
import {dailyJobPhotoUrls} from './supabase-storage'

type Db=Prisma.TransactionClient
const eligibleWhere={role:'TRANSPORTER',accountStatus:'ACTIVE',workRestricted:false,dailyJobEmails:true,emailVerifiedAt:{not:null},insuranceDeclaredAt:{not:null},insuranceDeclarationVersion:declarationVersion,OR:[{transporterVerification:null},{transporterVerification:{is:{status:{not:'SUSPENDED'}}}}]} satisfies Prisma.UserWhereInput
const emailFormat=z.string().email()
const enabled=()=>process.env.VERCEL_ENV==='production'&&transactionalNotificationsEnabled()&&!!process.env.RESEND_API_KEY
const hash=(v:unknown)=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
export const version=(j:Listing)=>hash([j.id,jobInfo(j),j.collectionDate,j.windowEnd,j.vehiclePhotoPath])
export const groupCounts=(jobs:Listing[])=>{
  const scrap=jobs.filter(job=>jobInfo(job).scrap).length
  return {jobs:jobs.length-scrap,scrap}
}

async function audience(db:Db,ids?:string[]){
  const users=await db.user.findMany({where:{...eligibleWhere,...(ids?{id:{in:ids}}:{})},
    select:{id:true,email:true,name:true},orderBy:{id:'asc'}})
  const seen=new Set<string>()
  return users.filter(user=>{
    const address=user.email.trim().toLowerCase()
    if(seen.has(address)||!emailFormat.safeParse(address).success||
      /(?:\.(?:test|invalid|example|localhost)|@(?:.*\.)?example\.(?:org|com|net))$/.test(address))return false
    seen.add(address)
    return true
  })
}

export async function inventory(db:Db,ids?:string[],at=new Date()){
  const cutoff=collectionDateCutoff(at)
  return db.transportJob.findMany({where:{
    ...(ids?{id:{in:ids}}:{}),marketHidden:false,withdrawnAt:null,status:{in:['OPEN','QUOTED']},
    customer:{accountStatus:'ACTIVE'},OR:[{windowEnd:{gte:cutoff}},{windowEnd:null,collectionDate:{gte:cutoff}}]},
    select:{id:true,vehicleMake:true,vehicleModel:true,vehiclePhotoPath:true,collection:true,delivery:true,
      collectionDate:true,windowEnd:true,transportType:true,marketDetails:true,createdAt:true},
    orderBy:[{createdAt:'desc'},{id:'asc'}]})
}
type Listing=Awaited<ReturnType<typeof inventory>>[number]

const ukTime=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hourCycle:'h23',
  year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})
// The input always represents UK wall time, even when an admin is abroad.
export function parseUKTime(value:string){
  const utc=Date.parse(value+'Z')
  ensure(Number.isFinite(utc),'Choose a valid UK date and time.')
  const choices=[new Date(utc),new Date(utc-3600000)].filter(date=>{
    const p=Object.fromEntries(ukTime.formatToParts(date).map(x=>[x.type,x.value]))
    return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`===value
  })
  ensure(choices.length===1,'Choose a valid UK time outside the hour when the clocks change.')
  return choices[0]
}

const selection={
  ids:z.array(z.string().min(1).max(100)).min(1),
  when:z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/).nullable()
}
const schema=z.discriminatedUnion('action',[
  z.object({action:z.literal('preview'),...selection}).strict(),
  z.object({action:z.literal('confirm'),...selection,id:z.string().uuid(),snapshot:z.string().length(64),confirmed:z.literal(true)}).strict(),
  z.object({action:z.literal('cancel'),id:z.string().uuid()}).strict()
])
function report(row:TransporterSummary){
  const {id,status,createdAt,scheduledAt,startedAt,jobs,scrap,recipients,accepted,removed}=row
  return {id,status,createdAt,scheduledAt,startedAt,jobs,scrap,recipients,accepted,removed}
}

async function latest(db:Db){
  return db.transporterSummary.findFirst({orderBy:[{createdAt:'desc'},{id:'desc'}]})
}
async function preview(db:Db,actor:string,ids:string[],when:string|null,id:string){
  const scheduledAt=when?parseUKTime(when):null
  ensure(!scheduledAt||scheduledAt.getTime()>Date.now(),'Choose a time in the future (UK time).')
  const [jobs,users,last]=await Promise.all([inventory(db,ids),audience(db),latest(db)])
  ensure(jobs.length===ids.length,'A selection is no longer available. Refresh the listings and choose again.')
  if(scheduledAt){
    const cutoff=collectionDateCutoff(scheduledAt)
    const expired=jobs.filter(j=>(j.windowEnd??j.collectionDate)<cutoff)
    ensure(!expired.length,`${expired.map(j=>jobInfo(j).vehicle).join(', ')} will have expired. Remove the listing or choose an earlier time.`)
  }
  const versions=jobs.map(version)
  const snapshot=hash([actor,id,versions,users.map(u=>[u.id,u.email]),scheduledAt,last?.id,last?.status])
  return {versions,snapshot,jobs,users,scheduledAt}
}

export async function summaryDashboard(){
  const [jobs,users,history,pending]=await Promise.all([inventory(prisma),audience(prisma),
    prisma.transporterSummary.findMany({orderBy:{createdAt:'desc'},take:20}),
    prisma.transporterSummary.findFirst({where:{status:{in:['scheduled','sending']}}})])
  return {enabled:enabled(),recipients:users.length,history:history.map(report),
    pending:pending?{...report(pending),ids:pending.listingIds}:null,
    listings:jobs.map(j=>({id:j.id,...jobInfo(j),posted:j.createdAt,
      lastSent:history.find(h=>h.accepted>0&&h.listingIds.includes(j.id))?.startedAt}))}
}

// A single transaction claims a send before contacting the provider. A concurrent
// confirmation, cancellation or cron invocation cannot claim it a second time.
async function lock(db:Db){
  await db.$queryRaw`SELECT 1::int AS locked FROM pg_advisory_xact_lock(381715344)`
  await db.transporterSummary.updateMany({where:{status:'sending',startedAt:{lt:new Date(Date.now()-360000)}},data:{status:'unconfirmed'}})
}
async function stillAdmin(db:Db,id:string){
  return !!await db.user.findFirst({where:{id,role:'ADMIN',accountStatus:'ACTIVE'},select:{id:true}})
}

export async function summaryAction(actor:string,raw:unknown){
  const input=schema.parse(raw)
  if(input.action==='preview'){
    const id=randomUUID()
    const p=await preview(prisma,actor,input.ids,input.when,id)
    const photos=await dailyJobPhotoUrls(p.jobs.flatMap(j=>j.vehiclePhotoPath?[j.vehiclePhotoPath]:[]))
    const message=digestMessage({name:'',email:''},p.jobs,p.scheduledAt??new Date(),photos)
    return {id,snapshot:p.snapshot,scheduledAt:p.scheduledAt,recipients:p.users.length,...groupCounts(p.jobs),
      html:message.dailyJobSummaryHtml,subject:message.subject}
  }
  ensure(process.env.VERCEL_ENV==='production','Only available in production.')
  const result=await prisma.$transaction(async db=>{
    await lock(db)
    ensure(await stillAdmin(db,actor),'Administrator access required.')
    if(input.action==='cancel'){
      const changed=await db.transporterSummary.updateMany({where:{id:input.id,status:'scheduled'},data:{status:'cancelled'}})
      ensure(changed.count,'This summary has already started or was cancelled. Refresh the history.')
      return {status:'cancelled'} as const
    }
    ensure(enabled(),'Email sending is unavailable.')
    ensure(!await db.transporterSummary.findFirst({where:{OR:[{id:input.id},{status:{in:['scheduled','sending']}}]}}),
      'A summary is already queued, sending or processed. Refresh the history.')
    const p=await preview(db,actor,input.ids,input.when,input.id)
    ensure(p.snapshot===input.snapshot,'The listings, audience or history changed. Review a fresh preview.')
    ensure(p.users.length,'There are no eligible transporters.')
    const row=await db.transporterSummary.create({data:{id:input.id,actor,scheduledAt:p.scheduledAt,
      startedAt:p.scheduledAt?null:new Date(),status:p.scheduledAt?'scheduled':'sending',versions:p.versions,
      listingIds:p.jobs.map(j=>j.id),...groupCounts(p.jobs),recipients:p.users.length}})
    return {row,users:p.users}
  },{timeout:15000})
  if(!('row' in result)||!result.row)return {status:'cancelled'}
  return result.row.scheduledAt?report(result.row):deliver(result.row,result.users)
}

async function deliver(row:TransporterSummary,users:Awaited<ReturnType<typeof audience>>){
  const where={id:row.id}
  const deadline=Date.now()+240000
  let accepted=0
  const finish=async(status:string)=>report(await prisma.transporterSummary.update({where,data:{status,accepted}}))
  try{
    const expected=new Map(row.listingIds.map((id,i)=>[id,row.versions[i]]))
    const current=async()=>(await inventory(prisma,row.listingIds)).filter(j=>expected.get(j.id)===version(j))
    const jobs=await current()
    const removed=expected.size-jobs.length
    await prisma.transporterSummary.update({where,data:{...groupCounts(jobs),removed,listingIds:jobs.map(j=>j.id),versions:jobs.map(version),recipients:users.length}})
    if(!jobs.length||!users.length)return finish('skipped')
    const photos=await dailyJobPhotoUrls(jobs.flatMap(j=>j.vehiclePhotoPath?[j.vehiclePhotoPath]:[]))
    for(let i=0;i<users.length;i+=100){
      if(i)await new Promise(resolve=>setTimeout(resolve,650))
      if(Date.now()>deadline)return finish(accepted?'partial':'skipped')
      const batch=users.slice(i,i+100)
      const [live,list,authorised]=await Promise.all([audience(prisma,batch.map(u=>u.id)),current(),stillAdmin(prisma,row.actor)])
      if(!enabled()||!authorised||list.length!==jobs.length)return finish(accepted?'partial':'skipped')
      const recipients=live.filter(u=>batch.some(old=>old.id===u.id&&old.email===u.email))
      if(!recipients.length)continue
      const messages=recipients.map(user=>digestMessage(user,list,row.startedAt!,photos))
      const result=await sendTransactionalEmailBatch(messages,`summary-${row.id}-${i}`,AbortSignal.timeout(15000))
      if(!result.sent)return finish(accepted?'partial':'skipped')
      accepted+=result.count
      await prisma.transporterSummary.update({where,data:{accepted}})
    }
    return finish(accepted===users.length?'sent':accepted?'partial':'skipped')
  }catch{
    // Ambiguous provider timeout. Never retry an uncertain delivery automatically.
    return finish('unconfirmed')
  }
}

export async function processScheduledSummary(){
  if(process.env.VERCEL_ENV!=='production')return {status:'disabled'}
  const due={status:'scheduled',scheduledAt:{lte:new Date()}}
  if(!await prisma.transporterSummary.findFirst({where:{OR:[due,{status:'sending',startedAt:{lt:new Date(Date.now()-360000)}}]},select:{id:true}}))return {status:'idle'}
  const claim=await prisma.$transaction(async db=>{
    await lock(db)
    const scheduled=await db.transporterSummary.findFirst({where:due})
    if(!scheduled)return null
    const allowed=enabled()&&await stillAdmin(db,scheduled.actor)
    const row=await db.transporterSummary.update({where:{id:scheduled.id},data:{startedAt:new Date(),status:allowed?'sending':'skipped'}})
    return {row,users:allowed?await audience(db):[]}
  },{timeout:15000})
  if(!claim)return {status:'idle'}
  return claim.row.status==='sending'?deliver(claim.row,claim.users):report(claim.row)
}
