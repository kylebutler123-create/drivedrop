import {createHash} from 'node:crypto'
import {currentSessionTokenHash} from './auth'
import {prisma} from './prisma'

// Public WebSocket credentials, scoped to this Supabase project. Other
// environments use the normal signed-in refresh until configured separately.
const host='srqhjgrhgyyfdaxckjum.supabase.co'
const publishable='sb_publishable_ZHhs2yUMwRG3mnPBFZqOnA_kRdG9Nm4'
const configured=()=>process.env.SUPABASE_URL?.replace(/\/$/,'')==='https://'+host
const prefix='moveamotor:inbox:v1:'

// One opaque wake-up channel per session, derived from its random 256-bit
// credential. Never expose the credential, its stored hash, or an account ID.
// A broadcast is untrusted and can only prompt an authenticated refresh.
export async function liveInbox(){
 if(!configured())return
 const hash=await currentSessionTokenHash()
 if(!hash)return
 return {
  url:'wss://'+host+'/realtime/v1/websocket?vsn=1.0.0&apikey='+publishable,
  topic:'inbox-'+createHash('sha256').update(prefix+hash).digest('hex')
 }
}

// Run only after the authorisation checks and transaction have succeeded.
// An expired/signed-out session immediately stops receiving future signals.
// No chat, listing, or user data is sent via the broadcast service.
export async function notifyInbox(author:string,peer:string,listing?:string){
 if(!configured())return
 try{
  // Query only active devices for the participants. A withdrawn/reopened
  // listing also affects transporters who quoted that specific listing.
  const topics=await prisma.$queryRaw<{topic:string}[]>`
   SELECT 'inbox-' || encode(sha256(convert_to(${prefix} || s."tokenHash", 'UTF8')), 'hex') AS topic
   FROM "Session" s
   WHERE s."expiresAt" > now() AND (
    s."userId" IN (${author},${peer}) OR
    s."userId" IN (SELECT q."transporterId" FROM "Quote" q WHERE q."jobId"=${listing??null}::text)
   )`
  // Direct Broadcast doesn't depend on database change replication.
  for(let i=0;i<topics.length;i+=50){
   const messages=topics.slice(i,i+50).map(({topic})=>({topic,event:'refresh',payload:{},private:false}))
   const result=await fetch('https://'+host+'/realtime/v1/api/broadcast',{
    method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(3500),
    headers:{'Content-Type':'application/json',apikey:publishable},body:JSON.stringify({messages})
   })
   if(!result.ok)throw new Error('Signal rejected')
  }
 }catch{
  // A committed message must never be retried because the signal failed.
  console.warn('Inbox signal unavailable; clients will refresh automatically')
 }
}
