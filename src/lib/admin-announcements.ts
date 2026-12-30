import {createHash} from 'node:crypto'
import {z} from 'zod'
import type {Prisma,User} from '@prisma/client'
import {prisma} from './prisma'
import {ensure} from './market-problem'
import {ukMobile} from './uk-mobile'
import {serviceTexts} from './transporter-alerts'
import {hasDeclaration} from './transporter-declaration'
import {wantsQuoteTexts} from './quote-texts'
import {transactionalNotificationsEnabled,sendTransactionalEmailBatch} from './email'
import {singleAnnouncement, smsCost, smsPence, smsEnabled, smsUsage, spareTexts,
  reserveAnnouncementTexts, deliverReservedSms, warnAdmins} from './sms'

const fields={
  channel:z.enum(['email','sms']),
  audience:z.enum(['all','customers','transporters','transporterNotices','self']),
  subject:z.string().trim().max(120),
  body:z.string().trim().min(1).max(4000)
}
const preview=z.object({action:z.literal('preview'),...fields}).strict()
const confirm=z.object({action:z.literal('send'),...fields,previewId:z.string().uuid(),
  serviceOnly:z.literal(true),generalNotice:z.literal(true).optional(),
  quantity:z.number().int().positive(),mobileEnding:z.string().max(4).optional()}).strict()
const input=z.discriminatedUnion('action',[preview,confirm])
type Draft=z.infer<typeof preview>|z.infer<typeof confirm>
type Database=Prisma.TransactionClient
const columns={id:true,name:true,role:true,email:true,emailVerifiedAt:true,phone:true,verifiedMobile:true,marketProfile:true,workRestricted:true,
  insuranceDeclaredAt:true,insuranceDeclarationVersion:true,transporterVerification:{select:{status:true}}} as const
type Contact=Pick<User,'email'|'emailVerifiedAt'|'phone'>
const emailFormat=z.string().email()
function emailFor(u:Contact){
  const address=u.email.trim().toLowerCase()
  if(!u.emailVerifiedAt||!emailFormat.safeParse(address).success ||
    /(?:\.(?:test|invalid|example|localhost)|@(?:.*\.)?example\.(?:org|com|net))$/.test(address))return null
  return address
}

// Only the original transporter accounts have this service-notice exception.
// Resolve the current mobile from the account at review and again at send.
// This is neither proof of ownership nor marketing consent.
function earlierNoticeAccounts(){
  const value=process.env.MOVEAMOTOR_TRANSPORTER_NOTICE_ACCOUNTS
  if(process.env.VERCEL_ENV!=='production'||!value)return new Set<string>()
  return new Set(value.split(',').filter(s=>/^[0-9a-f]{64}$/.test(s)))
}

// A separate approval for the fixed job/scrap summary only. Bind each approval
// to both the account and the number, never to an entire registration period.
// Do not use it for identity, account recovery, free-form SMS or promotions.
function jobNoticePairs(){
  const raw=process.env.VERCEL_ENV==='production'?process.env.MOVEAMOTOR_JOB_NOTICE_PAIRS:''
  return new Set((raw||'').split(',').filter(v=>/^[0-9a-f]{64}$/.test(v)))
}

async function contacts(db:Database){
  const list=await db.user.findMany({where:{accountStatus:'ACTIVE',role:{in:['CUSTOMER','TRANSPORTER']}},
    select:columns,orderBy:{id:'asc'}})
  const earlier=earlierNoticeAccounts()
  const pairs=jobNoticePairs()
  const usedBy=new Map<string,number>()
  const accounts=list.map(u=>{
    const mobile=ukMobile(u.phone)
    for(const n of new Set([mobile,u.verifiedMobile])){
      if(n)usedBy.set(n,(usedBy.get(n)??0)+1)
    }
    return {u,mobile}
  })
  const emails=new Set<string>(),phones=new Set<string>()
  return accounts.map(({u,mobile})=>{
    const email=emailFor(u)
    const permitted=u.role==='TRANSPORTER'?serviceTexts(u.marketProfile):wantsQuoteTexts(u.marketProfile)
    const noticeOnly=mobile&&permitted&&u.role==='TRANSPORTER'&&email&&!u.verifiedMobile&&
      usedBy.get(mobile)===1&&earlier.has(createHash('sha256')
        .update('transporter-notice-account-v1:'+u.id).digest('hex'))?mobile:null
    const row={id:u.id,eligible:!u.workRestricted&&hasDeclaration(u)&&u.transporterVerification?.status!=='SUSPENDED',role:u.role==='CUSTOMER'?'customers':'transporters',
      email:email&&!emails.has(email)?email:null,
      sms:mobile&&permitted&&mobile===u.verifiedMobile&&!phones.has(mobile)?mobile:null,
      noticeOnly}
    if(row.email)emails.add(row.email)
    if(row.sms)phones.add(row.sms)
    const jobOnly=mobile&&permitted&&u.role==='TRANSPORTER'&&email&&!u.verifiedMobile&&
      usedBy.get(mobile)===1&&pairs.has(createHash('sha256')
        .update('job-notice-pair-v1:'+u.id+':'+mobile).digest('hex'))?mobile:null
    const destination=row.sms||row.noticeOnly||jobOnly
    const reasons:string[]=[]
    if(!permitted)reasons.push('Service texts switched off')
    if(!u.phone?.trim())reasons.push('No mobile saved')
    else if(!mobile)reasons.push('Invalid UK mobile')
    else if(!destination&&permitted){
      if(u.verifiedMobile&&mobile!==u.verifiedMobile)reasons.push('Mobile has changed')
      else if((usedBy.get(mobile)||0)>1)reasons.push('Number shared by accounts')
      else reasons.push('Mobile not verified')
    }
    if(u.workRestricted)reasons.push('Work restricted')
    if(u.transporterVerification?.status==='SUSPENDED')reasons.push('Transporter suspended')
    if(!hasDeclaration(u))reasons.push('Declaration missing or out of date')
    return {...row,name:u.name,ending:mobile?.slice(-4)??null,reasons,jobOnly}
  })
}

async function jobAudience(db:Database){
  const targets:{id:string,to:string,noticeOnly:boolean}[]=[]
  const accounts:{name:string,ending:string|null,category:'verified'|'general'|'jobs'|'excluded',reasons:string[]}[]=[]
  for(const row of await contacts(db)){
    if(row.role!=='transporters')continue
    const to=row.sms||row.noticeOnly||row.jobOnly
    const included=!!to&&row.eligible
    if(included&&to)targets.push({id:row.id,to,noticeOnly:!row.sms})
    accounts.push({name:row.name,ending:row.ending,
      category:!included?'excluded':row.sms?'verified':row.noticeOnly?'general':'jobs',
      reasons:included?[]:row.reasons})
  }
  return {targets,accounts}
}

export async function jobTextRecipients(db:Database){
  return (await jobAudience(db)).targets
}

// Only masked values leave the server through the admin-only dashboard.
export async function jobTextReport(){
  const {targets,accounts}=await jobAudience(prisma)
  accounts.sort((a,b)=>a.name.localeCompare(b.name,'en-GB',{sensitivity:'base'}))
  return {recipients:targets.length,unverified:targets.filter(t=>t.noticeOnly).length,accounts}
}

function selfDestination(admin:Contact,channel:Draft['channel']){
  // A self-test never accepts a destination from the client. An admin's
  // existing contact number is not attached to a marketplace login by a test.
  if(!emailFor(admin))return null
  return channel==='sms'?ukMobile(admin.phone):emailFor(admin)
}

function emailReady(){
  return process.env.VERCEL_ENV==='production'&&transactionalNotificationsEnabled()&&!!process.env.RESEND_API_KEY
}

const historyFields={id:true,sentAt:true,channel:true,audience:true,subject:true,body:true,
  quantity:true,accepted:true,rejected:true,complete:true} as const

export async function announcementDashboard(admin:User,offset:number){
  const [members,usage,records]=await Promise.all([contacts(prisma),smsUsage(),
    prisma.adminAnnouncement.findMany({where:{sentAt:{not:null}},select:historyFields,
      orderBy:[{sentAt:'desc'},{id:'desc'}],skip:offset,take:11})])
  const breakdown=(group:typeof members)=>({total:group.length,email:group.filter(x=>x.email).length,sms:group.filter(x=>x.sms).length})
  const transporters=breakdown(members.filter(x=>x.role==='transporters'))
  const unverified=members.filter(x=>x.noticeOnly).length
  return {groups:{all:breakdown(members),customers:breakdown(members.filter(x=>x.role==='customers')),
      transporters,transporterNotices:{total:transporters.total,sms:transporters.sms+unverified,unverified}},
    self:{email:!!selfDestination(admin,'email'),sms:selfDestination(admin,'sms')?.slice(-2)||null},
    enabled:{email:emailReady(),sms:smsEnabled()},usage,smsPence,available:spareTexts(usage),more:records.length>10,
    history:records.slice(0,10).map(r=>({...r,subject:r.audience==='jobAlerts'?null:r.subject,cost:r.channel==='sms'?smsCost(r.quantity):0,
      pending:!r.complete&&Date.now()-Number(r.sentAt)<300_000}))}
}

async function resolveDraft(db:Database,actor:string,d:Draft){
  const admin=await db.user.findFirst({where:{id:actor,role:'ADMIN',accountStatus:'ACTIVE'},select:columns})
  ensure(admin,'Sign in as an administrator.')
  const sms=d.channel==='sms'
  const notices=d.audience==='transporterNotices'
  if(notices){
    ensure(sms,'General transporter notices are available by text only.')
    if(d.action==='send')ensure(d.generalNotice,'Confirm this notice is general and contains no private or promotional content.')
  }
  ensure(sms?smsEnabled():emailReady(),'Sending is unavailable for this channel.')
  const subject=sms?'':d.subject
  const body=sms?'MoveAMotor - '+d.body:d.body
  ensure(!/[\u0000-\u0009\u000b-\u001f\u007f]/.test(body),'Remove special control characters from the message.')
  if(sms){
    ensure(!d.subject&&singleAnnouncement(body),'Use plain text and keep the message within one SMS, including the MoveAMotor prefix.')
  }else ensure(subject&&!/[\r\n\u0000-\u001f\u007f]/.test(subject),'Enter an email subject on one line.')
  const targets:{id:string,to:string,noticeOnly?:true}[]=[]
  if(d.audience==='self'){
    const to=selfDestination(admin,d.channel)
    ensure(to,'No suitable contact is saved for this admin account.')
    if(sms&&d.action==='send')ensure(d.mobileEnding===to.slice(-4),'Check the last four digits of your saved number.')
    targets.push({id:admin.id,to})
  }else{
    for(const row of await contacts(db)){
      if(notices){
        if(row.role!=='transporters')continue
        if(row.sms)targets.push({id:row.id,to:row.sms})
        else if(row.noticeOnly)targets.push({id:row.id,to:row.noticeOnly,noticeOnly:true})
        continue
      }
      const to=row[d.channel]
      if(to&&(d.audience==='all'||row.role===d.audience))targets.push({id:row.id,to})
    }
  }
  const unverified=targets.filter(t=>t.noticeOnly).length
  if(notices)ensure(unverified>0,'No unverified mobiles remain eligible. Refresh and select verified transporters.')
  ensure(targets.length,'No eligible recipients. Try a different audience or channel.')
  // Include each destination so changing a number invalidates a previous
  // preview even when the count and total cost stay exactly the same.
  const digest=createHash('sha256').update(JSON.stringify([d.audience,d.channel,subject,body,targets])).digest('hex')
  return {targets,digest,subject,body,quantity:targets.length,unverified}
}

export async function announcementAction(admin:User,raw:unknown){
  const d=input.parse(raw)
  const sms=d.channel==='sms'
  const maxAge=10*60*1000
  const budgetError='This group no longer fits the available text allowance. Choose email or a smaller audience.'
  if(d.action==='preview'){
    const {digest,quantity,subject,body,unverified}=await resolveDraft(prisma,admin.id,d)
    if(sms)ensure(quantity<=spareTexts(await smsUsage()),budgetError)
    await prisma.adminAnnouncement.deleteMany({where:{sentAt:null,createdAt:{lt:new Date(Date.now()-maxAge)}}})
    const {id}=await prisma.adminAnnouncement.create({data:{actor:admin.id,digest,quantity,channel:d.channel,audience:d.audience}})
    return {previewId:id,quantity,subject,body,unverified,cost:sms?smsCost(quantity):0,channel:d.channel,audience:d.audience}
  }
  const stale='This preview has expired, changed or already been used. Check history and preview again.'
  const run=await prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1::int AS locked FROM pg_advisory_xact_lock(381715343)`
    const now=new Date()
    const draft=await resolveDraft(tx,admin.id,d)
    ensure(draft.quantity===d.quantity,stale)
    const claimed=await tx.adminAnnouncement.updateMany({
      where:{id:d.previewId,actor:admin.id,sentAt:null,createdAt:{gt:new Date(+now-maxAge)},digest:draft.digest},
      data:{sentAt:now,body:draft.body,subject:draft.subject||null}})
    ensure(claimed.count===1,stale)
    const duplicate=await tx.adminAnnouncement.findFirst({where:{id:{not:d.previewId},digest:draft.digest,
      sentAt:{gt:new Date(+now-5*60_000)}},select:{id:true}})
    ensure(!duplicate,'This message was just submitted. Check history before sending it again.')
    const reserved=sms?await reserveAnnouncementTexts(tx,draft.quantity):null
    ensure(!sms||reserved,budgetError)
    return {...draft,reserved}
  },{isolationLevel:'ReadCommitted',timeout:15000})

  return deliverAnnouncement(d.previewId,run)
}

export async function deliverAnnouncement(previewId:string,run:{
  quantity:number,targets:{to:string}[],body:string,subject:string,
  reserved:Awaited<ReturnType<typeof reserveAnnouncementTexts>>
}){
  // The claim is committed first. Never replay an ambiguous provider result.
  // Each email has its own envelope. The history retains aggregate results only.
  let accepted=0,rejected=0
  const save=(complete:boolean)=>prisma.adminAnnouncement.update({where:{id:previewId},data:{accepted,rejected,complete}})
  if(run.reserved){
    const {ids,warn}=run.reserved
    for(let i=0;i<ids.length;i+=4){
      const states=await Promise.all(run.targets.slice(i,i+4).map(({to},j)=>
        deliverReservedSms(ids[i+j],to,run.body,'announcements').catch(()=>'unknown')))
      accepted+=states.filter(s=>s==='accepted').length
      rejected+=states.filter(s=>s==='rejected').length
      await save(false)
    }
    if(warn)await warnAdmins().catch(()=>console.error('SMS usage warning unavailable'))
  }else{
    for(let i=0;i<run.quantity;i+=100){
      const batch=run.targets.slice(i,i+100).map(({to})=>({to,subject:run.subject,heading:run.subject,body:run.body}))
      try{
        const result=await sendTransactionalEmailBatch(batch,'announcement-'+previewId+'-'+i,AbortSignal.timeout(15000))
        if(result.sent)accepted+=result.count
        else rejected+=batch.length
      }catch(e){
        if(e instanceof Error&&/^TRANSACTIONAL_EMAIL_BATCH_4\d\d$/.test(e.message))rejected+=batch.length
      }
      await save(false)
    }
  }
  await save(true)
  return {accepted,rejected,unconfirmed:run.quantity-accepted-rejected}
}
