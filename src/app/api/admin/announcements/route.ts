import {z} from 'zod'
import {currentUser} from '@/lib/auth'
import {Problem} from '@/lib/market-problem'
import {checkRateLimit,rateLimitResponse} from '@/lib/rate-limit'
import {announcementAction,announcementDashboard} from '@/lib/admin-announcements'

export const dynamic='force-dynamic'
export const maxDuration=300
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}})

async function handle(req:Request){
  try{
    const u=await currentUser()
    if(!u||u.role!=='ADMIN')return json({error:'Administrator access required.'},403)
    const rate=checkRateLimit(req,'admin-announcements',60,60000,u.id)
    if(!rate.allowed)return rateLimitResponse(rate.retryAfterSeconds)
    if(req.method==='GET'){
      const offset=z.coerce.number().int().nonnegative().max(1000000).parse(new URL(req.url).searchParams.get('offset')||0)
      return json(await announcementDashboard(u,offset))
    }
    const origin=req.headers.get('origin')
    if(!origin||new URL(origin).host!==req.headers.get('host')||req.headers.get('x-moveamotor')!=='web'||
       !req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Invalid request.'},403)
    const raw=await req.text()
    if(raw.length>16000)return json({error:'Message too long.'},413)
    return json(await announcementAction(u,JSON.parse(raw)))
  }catch(e){
    if(e instanceof Problem)return json({error:e.message},400)
    if(e instanceof z.ZodError||e instanceof SyntaxError)return json({error:'Check the announcement fields and confirmation.'},400)
    return json({error:'Unable to confirm the result. Check announcement history before trying again.'},503)
  }
}
export {handle as GET,handle as POST}
