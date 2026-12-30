import {z} from 'zod'
import {currentUser} from '@/lib/auth'
import {Problem} from '@/lib/market-problem'
import {checkRateLimit,rateLimitResponse} from '@/lib/rate-limit'
import {jobTextAction,textDashboard} from '@/lib/job-texts'
import {jobTextReport} from '@/lib/admin-announcements'
import {summaryAction,summaryDashboard} from '@/lib/job-digest'

export const dynamic='force-dynamic'
export const maxDuration=300
const json=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store',Vary:'Cookie'}})

async function handle(req:Request){
  try{
    const u=await currentUser()
    if(!u||u.role!=='ADMIN'||u.accountStatus!=='ACTIVE')return json({error:'Administrator access required.'},403)
    const rate=checkRateLimit(req,'job-digest',60,60000,u.id)
    if(!rate.allowed)return rateLimitResponse(rate.retryAfterSeconds)
    if(req.method==='GET'){
      if(new URL(req.url).searchParams.get('recipients')==='1')return json(await jobTextReport())
      const [summary,sms]=await Promise.all([summaryDashboard(),textDashboard()])
      return json({...summary,sms})
    }
    const origin=req.headers.get('origin')
    if(!origin||new URL(origin).host!==req.headers.get('host')||req.headers.get('x-moveamotor')!=='web'||
       !req.headers.get('content-type')?.startsWith('application/json'))return json({error:'Invalid request.'},403)
    const raw=await req.text()
    if(raw.length>256000)return json({error:'Selection too large.'},413)
    const data=JSON.parse(raw)
    if(data?.action==='previewText'||data?.action==='sendText')return json(await jobTextAction(u.id,data))
    return json(await summaryAction(u.id,data))
  }catch(e){
    if(e instanceof Problem)return json({error:e.message},400)
    if(e instanceof z.ZodError||e instanceof SyntaxError)return json({error:'Check the selection and confirmation.'},400)
    return json({error:'Unable to confirm the result. Check summary history before trying again.'},503)
  }
}
export {handle as GET,handle as POST}
