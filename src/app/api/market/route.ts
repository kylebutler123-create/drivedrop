import {mobileVerification} from '@/lib/mobile-verification'
import {after} from 'next/server'
import {registerPush,pushChat} from '@/lib/chat-push'
import {notifyInbox} from '@/lib/market-live'
import {notifyNewQuote} from '@/lib/quote-texts'
import {z} from 'zod'
import {currentUser} from '@/lib/auth'
import {checkRateLimit,rateLimitResponse} from '@/lib/rate-limit'
import {ensure,verification,Problem} from '@/lib/market-verification'
import {getFile,snapshot} from '@/lib/market-state'
import {contact,mutate,notifySupport,publishCustomerListing} from '@/lib/market-actions'
import {sendTransactionalEmailSafely} from '@/lib/email'
import {prisma} from '@/lib/prisma'
import {recordAudience,audienceReport} from '@/lib/website-analytics'
import {publicTransportJobs} from '@/lib/public-transport-jobs'
import {marketPoint} from '@/lib/market-point'
export const dynamic='force-dynamic'
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}})
export async function GET(request:Request){
 try{
  const params=new URL(request.url).searchParams
  if(params.get('liveJobs')==='1'){
   const limit=checkRateLimit(request,'public-jobs',45,60000)
   if(!limit.allowed)return rateLimitResponse(limit.retryAfterSeconds)
   try{
    return json({jobs:await publicTransportJobs()})
   }catch(error){
    // Keep database diagnostics on the server. Never log the query, locations
    // or connection string and never return the private marketplace snapshot.
    const cause=error as {code?:string,errorCode?:string}
    const code=cause?.code||cause?.errorCode||''
    console.error('Public transport feed unavailable',/^P\d{4}$/.test(code)?code:
     error instanceof Error?error.name:'unknown')
    return json({error:'Live jobs are temporarily unavailable.'},503)
   }
  }
  const u=await currentUser()
  if(params.has('alert')){
   if(u?.role!=='TRANSPORTER'||u.accountStatus!=='ACTIVE')return json({error:'Transporter access required.'},403)
   const limit=checkRateLimit(request,'job-alert',40,60000,u.id)
   if(!limit.allowed)return rateLimitResponse(limit.retryAfterSeconds)
   const id=z.string().uuid().safeParse(params.get('alert'))
   if(!id.success)return json({ids:[]})
   const alert=await prisma.adminAnnouncement.findFirst({where:{id:id.data,channel:'sms',audience:'jobAlerts',sentAt:{not:null}},select:{subject:true}})
   return json({ids:alert?.subject?JSON.parse(alert.subject):[]})
  }
  if(params.has('audience')){
   if(u?.role!=='ADMIN')return json({error:'Administrator access required.'},403)
   const days=Number(params.get('audience'))
   if(![1,7,30].includes(days))return json({error:'Invalid period.'},400)
   return json(await audienceReport(days))
  }
  if(params.has('contact')){
   if(u?.role!=='ADMIN')return json({error:'Administrator access required.'},403)
   const id=params.get('contact')||''
   if(!/^[a-z0-9-]{8,70}$/i.test(id))return json({error:'Invalid account.'},400)
   const person=await prisma.user.findFirst({where:{id,role:{not:'ADMIN'},accountStatus:'ACTIVE'},
    select:{name:true,email:true,emailVerifiedAt:true,phone:true,transporterVerification:{select:{phone:true}}}})
   if(!person)return json({error:'Account unavailable.'},404)
   return json({name:person.name,email:person.emailVerifiedAt?person.email:"Unverified",phone:person.phone?.trim()||person.transporterVerification?.phone?.trim()||null})
  }
  const file=params.get('file')
  if(file)return u?getFile(u,file,request.headers.get('range'),params.get('chatQuote')??params.get('voiceQuote')):json({error:'Sign in required.'},401)
  const query=params.get('near')
  if(query!==null){
   if(!u)return json({error:'Sign in required.'},401)
   if(query.length<2||query.length>80)return json({error:'Check the place name.'},400)
   const limit=checkRateLimit(request,'near',120,60000,u.id)
   if(!limit.allowed)return rateLimitResponse(limit.retryAfterSeconds)
   const point=await marketPoint(query.trim()).catch(()=>null)
   if(point)return json(point)
   return json({error:'Location unavailable. Try a nearby town or postcode.'},404)
  }
  return json(await snapshot(u))
 }catch{console.error('Unable to load marketplace');return json({error:'Could not load your account. Refresh to try again.'},503)}
}
export async function POST(request:Request){
 try{
  const origin=request.headers.get('origin')
  if(!request.headers.get('content-type')?.startsWith('application/json')||!origin||new URL(origin).host!==request.headers.get('host')||!request.headers.get('x-moveamotor'))return json({error:'Use the MoveAMotor website.'},403)
  const raw=await request.text()
  ensure(raw.length<2000000,'Attachment too large.')
  const d=JSON.parse(raw)
  if(d?.action==='audience'){
   if(raw.length>700)return json({error:'Invalid event.'},400)
   const limit=checkRateLimit(request,'website-counts',240,60000)
   if(!limit.allowed)return rateLimitResponse(limit.retryAfterSeconds)
   await recordAudience(request,await currentUser(),d)
   return json({ok:true})
  }
  const u=await currentUser()
  if(['recoverMobile','resetMobile','addMobile','verifyMobile','sendBackup','verifyBackup'].includes(d.action))return json(await mobileVerification(request,d,u))
  if(['register','verify','changeEmail'].includes(d.action))return json(await verification(request,d,u,publishCustomerListing))
  if(d.action==='contact'){
   const limit=checkRateLimit(request,'contact-enquiry',5,900000)
   if(!limit.allowed)return rateLimitResponse(limit.retryAfterSeconds)
   const result=await contact(d,u)
   after(()=>notifySupport('support'))
   return json(result)
  }
  if(!u)return json({error:'Please sign in again.'},401)
  const limit=checkRateLimit(request,'market:'+d.action,d.action==='report'?6:d.action==='post'?15:100,60000,u.id)
  if(!limit.allowed)return rateLimitResponse(limit.retryAfterSeconds)
  if(d.action==='pushDevice')return json(await registerPush(u,d))
  const result=await mutate(u,d)
  if(result.undoId)return json({ok:true,undoId:result.undoId})
  const {livePeer,liveListing,newQuoteId}=result
  if(livePeer)after(()=>notifyInbox(u.id,livePeer,liveListing))
  if(newQuoteId)after(()=>notifyNewQuote(newQuoteId))
  const chat=newQuoteId||result.messageQuoteId
  if(chat&&livePeer)after(()=>pushChat(u.id,livePeer,chat,!!newQuoteId))
  if(d.action==='post'&&result.jobId)return json({ok:true,jobId:result.jobId})
  if(d.action==='report')after(()=>notifySupport('report'))
  if('reply' in result&&result.reply){
   const sent=await sendTransactionalEmailSafely(result.reply)
   return json({ok:true,delivered:sent.sent})
  }
  return json({ok:true})
 }catch(e:any){
  if(e instanceof Problem)return json({error:e.message},400)
  if(e instanceof z.ZodError)return json({error:'Please check '+(e.issues[0]?.path?.join(' ')||'the highlighted fields')+' and try again.'},400)
  if(e?.code==='P2002'&&String(e.meta?.target).includes('verifiedMobile'))return json({error:'That mobile number is already registered.'},409)
  if(e?.code==='P2002')return json({error:'This address is already in use. Sign in or reset your password.'},409)
  console.error('Marketplace request could not be saved',e?.code||'invalid')
  return json({error:'We could not save this. Please refresh and try again.'},400)
 }
}
