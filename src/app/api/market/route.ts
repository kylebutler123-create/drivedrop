import {reviewRequestAllowed} from '@/lib/mobile-qa-policy'
import {z} from 'zod'
import {currentUser} from '@/lib/auth'
import {checkRateLimit,rateLimitResponse} from '@/lib/rate-limit'
import {ensure,Problem} from '@/lib/market-verification'
import {getFile,snapshot} from '@/lib/market-state'
import {mutate} from '@/lib/market-actions'
import {marketPoint} from '@/lib/market-point'
export const dynamic='force-dynamic'
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}})
export async function GET(request:Request){
  if (!reviewRequestAllowed(request.headers)) return Response.json({error:'Demo unavailable.'},{status:403})
 try{
  const u=await currentUser()
  const params=new URL(request.url).searchParams
  if(params.has('audience')||params.has('contact'))return json({error:'Demo accounts only.'},403)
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
  if (!reviewRequestAllowed(request.headers)) return Response.json({error:'Demo unavailable.'},{status:403})
 try{
  const origin=request.headers.get('origin')
  if(!request.headers.get('content-type')?.startsWith('application/json')||!origin||new URL(origin).host!==request.headers.get('host')||!request.headers.get('x-moveamotor'))return json({error:'Use the MoveAMotor website.'},403)
  const raw=await request.text()
  ensure(raw.length<2000000,'Attachment too large.')
  const d=JSON.parse(raw)
  if(d?.action==='audience')return json({ok:true})
  const u=await currentUser()
  if(!['settings','alerts','declare','customerPortrait','profile','removeProfilePhoto','post','withdraw',
      'restore','bid','withdrawBid','restoreBid','block','unblock','reply','report'].includes(d?.action))
   return json({error:'Use the shared demo sign-ins. This action is disabled in the test app.'},403)
  if(!u)return json({error:'Please sign in again.'},401)
  const limit=checkRateLimit(request,'market:'+d.action,d.action==='report'?6:d.action==='post'?15:100,60000,u.id)
  if(!limit.allowed)return rateLimitResponse(limit.retryAfterSeconds)
  await mutate(u,d)
  return json({ok:true})
 }catch(e:any){
  if(e instanceof Problem)return json({error:e.message},400)
  if(e instanceof z.ZodError)return json({error:'Please check '+(e.issues[0]?.path?.join(' ')||'the highlighted fields')+' and try again.'},400)
  if(e?.code==='P2002')return json({error:'This address is already in use. Sign in or reset your password.'},409)
  console.error('Marketplace request could not be saved',e?.code||'invalid')
  return json({error:'We could not save this. Please refresh and try again.'},400)
 }
}
