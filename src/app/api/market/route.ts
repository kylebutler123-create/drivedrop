import {after} from 'next/server'
import {z} from 'zod'
import {currentUser} from '@/lib/auth'
import {checkRateLimit,rateLimitResponse} from '@/lib/rate-limit'
import {ensure,verification,Problem} from '@/lib/market-verification'
import {getFile,snapshot} from '@/lib/market-state'
import {contact,mutate,notifySupport} from '@/lib/market-actions'
import {sendTransactionalEmailSafely} from '@/lib/email'
import {searchJobLocations,resolveJobOrigin,pointSchema,fullPostcode} from '@/lib/job-locations'
export const dynamic='force-dynamic'
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}})
export async function GET(request:Request){
 try{
  const u=await currentUser()
  const params=new URL(request.url).searchParams
  const file=params.get('file')
  if(file)return u?getFile(u,file):json({error:'Sign in required.'},401)
  const query=params.get('near')
  if(query&&u&&query.length>=2&&query.length<=80){
   const limit=checkRateLimit(request,'near',60,60000,u.id)
   if(!limit.allowed)return rateLimitResponse(limit.retryAfterSeconds)
   try{
    if(fullPostcode.test(query)){
     const value=encodeURIComponent(query.toUpperCase().replace(/\s/g,''))
     const response=await fetch('https://api.postcodes.io/postcodes/'+value,{next:{revalidate:86400},signal:AbortSignal.timeout(5500)})
     if(!response.ok)throw new Error('Postcode not found')
     const data=(await response.json()).result
     return json(pointSchema.parse({lat:data.latitude,lon:data.longitude}))
    }
    const hit=(await searchJobLocations(query))[0]
    if(hit)return json((await resolveJobOrigin(hit.origin)).point)
   }catch{}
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
  const u=await currentUser()
  if(['register','verify','changeEmail'].includes(d.action))return json(await verification(request,d,u))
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
  const result=await mutate(u,d)
  if(d.action==='report')after(()=>notifySupport('report'))
  if('reply' in result&&result.reply){
   const sent=await sendTransactionalEmailSafely(result.reply)
   return json({ok:true,delivered:sent.sent})
  }
  return json({ok:true})
 }catch(e:any){
  if(e instanceof Problem)return json({error:e.message},400)
  if(e instanceof z.ZodError)return json({error:'Please check '+(e.issues[0]?.path?.join(' ')||'the highlighted fields')+' and try again.'},400)
  if(e?.code==='P2002')return json({error:'This address is already in use. Sign in or reset your password.'},409)
  console.error('Marketplace request could not be saved',e?.code||'invalid')
  return json({error:'We could not save this. Please refresh and try again.'},400)
 }
}
