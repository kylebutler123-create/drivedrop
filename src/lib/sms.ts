import {createHmac} from 'node:crypto'
import type {Prisma} from '@prisma/client'
import {prisma} from './prisma'
import {sendTransactionalEmailSafely} from './email'
import {ukMobile} from './uk-mobile'

export const smsLimits = {
  registration:{label:'Registration & mobile checks',day:20,month:150},
  recovery:{label:'Password recovery',day:5,month:50},
  quotes:{label:'Quote alerts',day:20,month:100},
} as const
type Purpose=keyof typeof smsLimits
const purposes=Object.keys(smsLimits) as Purpose[]
const cap=purposes.reduce((n,p)=>n+smsLimits[p].month,0)
const daily=purposes.reduce((n,p)=>n+smsLimits[p].day,0)
const cost=(parts:number)=>Number((parts*0.0336).toFixed(2))
export function smsEnabled(){
  return process.env.VERCEL_ENV==='production' && process.env.MOVEAMOTOR_SMS_ENABLED==='true' && !!process.env.PURESMS_API_KEY?.trim()
}

async function usage(db:Prisma.TransactionClient,now:Date){
  const day=new Date(now.toISOString().slice(0,10)+'T00:00:00Z')
  const month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1))
  const events=await db.smsDispatch.findMany({where:{createdAt:{gte:month}},select:{purpose:true,state:true,createdAt:true}})
  const rows=purposes.map(purpose=>{
    const group=events.filter(e=>e.purpose===purpose)
    return {purpose,...smsLimits[purpose],today:group.filter(e=>e.createdAt>=day).length,
      used:group.length,accepted:group.filter(e=>e.state==='accepted').length,
      rejected:group.filter(e=>e.state==='rejected').length}
  })
  const accepted=rows.reduce((n,r)=>n+r.accepted,0)
  const rejected=rows.reduce((n,r)=>n+r.rejected,0)
  const used=events.length
  return {month:month.toISOString().slice(0,7),rows,cap,daily,today:rows.reduce((n,r)=>n+r.today,0),used,accepted,rejected,
    uncertain:used-accepted-rejected,estimated:cost(used-rejected),maxCost:cost(cap),enabled:smsEnabled()}
}
export const smsUsage=()=>usage(prisma,new Date())

// Serialize the count and reservation across all workers. Never hold this lock
// during network I/O. Even failed or uncertain attempts consume local allowance.
async function reserve(purpose:Purpose,recipient:string){
  return prisma.$transaction(async tx=>{
    await tx.$queryRaw`SELECT 1::int AS locked FROM pg_advisory_xact_lock(381715342)`
    const now=new Date()
    const hour=new Date(+now-3600000)
    const recipientKey=purpose==='quotes'?null:createHmac('sha256',process.env.PURESMS_API_KEY!)
      .update('mobile-code:'+recipient).digest('hex')
    if(recipientKey){
      const recent=await tx.smsDispatch.findMany({where:{recipientKey,createdAt:{gt:hour}},select:{createdAt:true}})
      if(recent.length>=3 || recent.some(r=>+now-+r.createdAt<60000))return null
    }
    const totals=await usage(tx,now)
    const row=totals.rows.find(r=>r.purpose===purpose)!
    if(row.used>=row.month || row.today>=row.day || totals.used>=cap || totals.today>=daily)return null
    await tx.smsDispatch.updateMany({where:{recipientKey:{not:null},createdAt:{lt:hour}},data:{recipientKey:null}})
    const entry=await tx.smsDispatch.create({data:{purpose,recipientKey,state:'reserved',createdAt:now}})
    return {id:entry.id,warn:totals.used+1===Math.ceil(cap*0.8)}
  },{isolationLevel:'ReadCommitted'})
}

async function warnAdmins(){
  const admins=await prisma.user.findMany({where:{role:'ADMIN',accountStatus:'ACTIVE',emailVerifiedAt:{not:null}},select:{email:true}})
  for(const admin of admins) await sendTransactionalEmailSafely({
    to:admin.email,subject:'MoveAMotor has used 80% of its SMS allowance',heading:'60 SMS parts left this month',
    body:'MoveAMotor has reserved 240 of 300 monthly SMS parts. See SMS usage in the Control Centre for the remaining allowance by purpose. Automatic top-ups have not been requested.',
    ctaPath:'/admin',ctaLabel:'View SMS usage',
  })
}

export async function sendSms(purpose:Purpose,recipient:string,content:string){
  // These fixed templates must never become multipart or user-authored.
  if(!smsEnabled()||ukMobile(recipient)!==recipient||!/^[A-Za-z0-9 .:/-]{1,160}$/.test(content))return false
  const claim=await reserve(purpose,recipient)
  if(!claim)return false
  let state='unknown'
  try{
    const response=await fetch('https://connect-api.divergent.cloud/sms/send',{
      method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(6000),
      headers:{'Content-Type':'application/json','X-Api-Key':process.env.PURESMS_API_KEY!.trim()},
      body:JSON.stringify({sender:'MoveAMotor',recipient,content,kind:purpose==='quotes'?'Transactional':'Authentication',
        unicode:'Deny',enableLinkShortening:false,messageLink:{include:false}})
    })
    if(response.ok && (await response.json())?.id)state='accepted'
    else if(response.status>=400&&response.status<500)state='rejected'
  }catch{
    // Never retry a request that might have reached the network.
  }
  if(state!=='accepted')console.error('MoveAMotor SMS not confirmed',purpose,state)
  await prisma.smsDispatch.update({where:{id:claim.id},data:{state}}).catch(()=>console.error('SMS status unavailable'))
  if(claim.warn)await warnAdmins().catch(()=>console.error('SMS usage warning unavailable'))
  return state==='accepted'
}
