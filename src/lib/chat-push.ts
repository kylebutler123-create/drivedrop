import type {User} from '@prisma/client'
import {z} from 'zod'
import {prisma} from './prisma'
import {currentSessionTokenHash} from './auth'
import {liveInbox} from './market-live'
import {ensure} from './market-problem'
import {activeJob,activeQuote} from './market-state'

const production=()=>process.env.VERCEL_ENV==='production'
const device=z.object({
 binding:z.string().regex(/^inbox-[a-f0-9]{64}$/),
 platform:z.enum(['ios','android']),
 token:z.string().max(256).regex(/^(?:Expo|Exponent)PushToken\[[a-zA-Z0-9_-]{8,200}\]$/).nullable()
})

// The browser cannot select the owner. Discard callbacks from an old login,
// including one that was still waiting for the OS permission prompt.
export async function registerPush(user:User,input:unknown){
 ensure(production()&&['CUSTOMER','TRANSPORTER'].includes(user.role))
 const {binding,platform,token}=device.parse(input)
 const hash=await currentSessionTokenHash()
 ensure(hash&&binding===(await liveInbox())?.topic)
 await prisma.$transaction(async tx=>{
  const session=await tx.session.findFirst({where:{tokenHash:hash,userId:user.id,expiresAt:{gt:new Date()},user:{accountStatus:'ACTIVE'}},select:{id:true}})
  ensure(session)
  const sessionId=session.id
  if(!token){
   await tx.pushDevice.deleteMany({where:{sessionId}})
   return
  }
  // A token may move to a new session after an account switch. Retire
  // obsolete registration IDs so an old receipt cannot remove a new device.
  await tx.pushDevice.deleteMany({where:{OR:[{token,sessionId:{not:sessionId}},{sessionId,token:{not:token}}]}})
  await tx.pushDevice.upsert({where:{sessionId},create:{sessionId,token,platform},update:{platform,updatedAt:new Date()}})
 },{isolationLevel:'Serializable'})
 return {ok:true}
}

type Delivery={status:string,id?:string,details?:{error?:string}}
async function expo<T>(endpoint:'send'|'getReceipts',data:unknown):Promise<T>{
 const key=process.env.EXPO_PUSH_ACCESS_TOKEN
 const response=await fetch('https://exp.host/--/api/v2/push/'+endpoint,{
  method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000),
  headers:{'Content-Type':'application/json',Accept:'application/json',...(key?{Authorization:'Bearer '+key}:{})},
  body:JSON.stringify(data)
 })
 if(!response.ok)throw new Error('Push service unavailable')
 const result=await response.json()
 if(!result?.data)throw new Error('No push result')
 return result.data
}

async function handleResult(deviceId:string,ticket:Delivery){
 if(ticket.status==='ok')return
 if(ticket.details?.error==='DeviceNotRegistered'){
  await prisma.pushDevice.deleteMany({where:{id:deviceId}})
 }else{
  // Never log a token, a notification body, or a provider response.
  console.warn(['InvalidCredentials','MismatchSenderId'].includes(ticket.details?.error||'')?
   'Check mobile push credentials':'Mobile push declined')
 }
}

// Invoked only for committed inserts. A failed push must not reject the
// message, trigger a second send, or change the SMS/real-time behaviour.
export async function pushChat(sender:string,recipient:string,quoteId:string,isQuote:boolean){
 if(!production()||sender===recipient)return
 try{
  const devices=await prisma.pushDevice.findMany({where:{session:{userId:recipient,expiresAt:{gt:new Date()},user:{accountStatus:'ACTIVE'}}},select:{id:true,token:true,platform:true}})
  if(!devices.length)return
  const q=await prisma.quote.findUnique({where:{id:quoteId},include:{job:true}})
  if(!q)return
  const customer=recipient===q.job.customerId
  if(recipient!==(customer?q.job.customerId:q.transporterId)||sender!==(customer?q.transporterId:q.job.customerId))return
  if(isQuote&&(!customer||!activeJob(q.job)||!activeQuote(q)))return
  if(await prisma.messageBlock.findFirst({where:{OR:[{blockerId:sender,blockedId:recipient},{blockerId:recipient,blockedId:sender}]}}))return
  const body=isQuote?(q.job.transportType==='SCRAP'?'You have a new scrap offer.':'You have a new transport quote.'):'You have a new message.'
  const tickets=await expo<Delivery[]>('send',devices.map(d=>({
   to:d.token,title:'MoveAMotor',body,priority:'high',sound:'default',ttl:86400,
   data:{type:'conversation',quoteId},threadId:quoteId,
   ...(d.platform==='android'?{channelId:'messages',tag:quoteId}:{})
  })))
  if(!Array.isArray(tickets)||tickets.length!==devices.length)throw new Error('Unexpected ticket count')
  const receipts:{id:string,deviceId:string}[]=[]
  for(const [i,t] of tickets.entries()){
   if(t.status==='ok'&&t.id)receipts.push({id:t.id,deviceId:devices[i].id})
   else await handleResult(devices[i].id,t)
  }
  if(receipts.length)await prisma.pushReceipt.createMany({data:receipts,skipDuplicates:true})
 }catch{console.warn('Could not confirm conversation push')}
}

export async function checkPushReceipts(){
 if(!production())return
 const now=Date.now()
 await prisma.pushDevice.deleteMany({where:{session:{expiresAt:{lte:new Date(now)}}}})
 await prisma.pushReceipt.deleteMany({where:{createdAt:{lt:new Date(now-86400000)}}})
 const items=await prisma.pushReceipt.findMany({where:{createdAt:{lt:new Date(now-900000)}},orderBy:{createdAt:'asc'},take:500})
 if(!items.length)return
 const status=await expo<Record<string,Delivery>>('getReceipts',{ids:items.map(t=>t.id)})
 const done:string[]=[]
 for(const item of items){
  const receipt=status[item.id]
  if(!receipt)continue
  await handleResult(item.deviceId,receipt)
  done.push(item.id)
 }
 if(done.length)await prisma.pushReceipt.deleteMany({where:{id:{in:done}}})
}
