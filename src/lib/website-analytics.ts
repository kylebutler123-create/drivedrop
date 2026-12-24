import {createHash} from 'node:crypto'
import {z} from 'zod'
import {prisma} from './prisma'
import {readPlacements} from './market-advertising'

const pages = {
  start:'Homepage', how:'How it works', client:'For customers', trader:'For transporters',
  about:'About us', help:'Help centre', advertise:'Advertise with us', contact:'Contact',
  terms:'Terms', privacy:'Privacy', erase:'Account deletion guide', login:'Sign in', register:'Registration',
  guideQuote:'Transport quotes guide', guideScrap:'Scrap car guide', guideRecovery:'Non-runner guide',
  home:'Customer dashboard', post:'Get a quote', mine:'Customer requests', jobs:'Available jobs',
  quotes:'My quotes', scrap:'Scrap a vehicle', buy:'Scrap vehicles', account:'Customer account',
  business:'Transporter account', inbox:'Messages', profile:'Profile', other:'Other account pages'
}
const slots = {
  homepage:['start'], dashboard:['home','post'], jobs:['jobs'], scrap:['scrap'],
  business:['business'], history:['mine'], parts:['mine','business'], camera:['mine','business']
}
const devices = ['Mobile','Desktop','Tablet'] as const
const sources = ['Google Ads','Google Search','Social media','Other search','Referral','Direct / unknown','Email','Other paid'] as const
const event = z.object({
  action:z.literal('audience'), view:z.uuid(), visitor:z.uuid(), kind:z.enum(['page','seen','click']),
  page:z.string().max(40), source:z.enum(sources), device:z.enum(devices),
  slot:z.string().max(16).default(''), brand:z.string().max(48).default('')
}).strict()
// The same filter is applied to member page views and registration totals.
const internal = '(@.*(example[.](test|com|org)|[.]invalid|[.]test)$|(^|[+._-])(demo|qa|test|reviewer|apple-review|play-review)[.+_-])'
const testUser = new RegExp(internal,'i')
const ukDay = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/London',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())
type Viewer = {role:string, email:string}|null
export async function recordAudience(req:Request, actor:Viewer, data:unknown){
  if(process.env.VERCEL_ENV!=='production'||req.headers.get('origin')!=='https://moveamotor.co.uk'||
    (req.headers.get('sec-fetch-site')||'same-origin')!=='same-origin'||
    (actor&&(actor.role==='ADMIN'||(testUser.test(actor.email)&&!actor.email.endsWith('@pending.invalid'))))||
    /bot\b|spider|crawler|headless|lighthouse|preview|slurp|uptimerobot|pagespeed/i.test(req.headers.get('user-agent')||''))return
  const result=event.safeParse(data)
  if(!result.success)return
  const {view,visitor,kind,page,source,device,slot,brand}=result.data
  if(!Object.hasOwn(pages,page))return
  if(['home','post','mine','scrap','account'].includes(page)&&actor?.role!=='CUSTOMER')return
  if(['jobs','quotes','business','buy'].includes(page)&&actor?.role!=='TRANSPORTER')return
  if(['inbox','profile','other'].includes(page)&&!actor)return
  if(kind==='page'){
    if(slot||brand)return
  }else{
    if(!Object.hasOwn(slots,slot)||!slots[slot as keyof typeof slots].includes(page))return
    // Only a current placement matching what was shown can accrue results.
    const live=await readPlacements(slot==='homepage'?undefined:actor?.role,ukDay())
    if(!brand||live[slot as keyof typeof live]?.brand!==brand)return
  }
  const key=createHash('sha256').update(visitor).digest('hex')
  await prisma.$executeRaw`
    insert into mam_metrics.events (view_key, visitor, event, page, source, device, slot, brand)
    values (${view}::uuid,${key},${kind},${page},${source},${device},${slot},${brand})
    on conflict do nothing`
}

type Stat={page:string|null,source:string|null,device:string|null,period:string|null,slot:string|null,brand:string|null,views:number,visitors:number,seen:number,clicks:number}
type Count={customers:number,transporters:number}
export async function audienceReport(days:number){
  const today=ukDay()
  const from=new Date(Date.parse(today)-(days-1)*86400000).toISOString().slice(0,10)
  const [rows,accounts,meta]=await Promise.all([
    prisma.$queryRaw<Stat[]>`
      with traffic as (
        select page, source, device, slot, brand, visitor, event,
          case when ${days}::int=1 then lpad(hour::text,2,'0') else day::text end period
        from mam_metrics.events where day between ${from}::date and ${today}::date
      )
      select page,source,device,period,slot,brand,
        (count(*) filter(where event='page'))::int views,
        (count(distinct visitor) filter(where event='page'))::int visitors,
        (count(*) filter(where event='seen'))::int seen,
        (count(*) filter(where event='click'))::int clicks
      from traffic group by grouping sets ((),(page),(source),(device),(period),(slot,brand))
      order by views desc, seen desc, page, source, device, slot, brand`,
    prisma.$queryRaw<Count[]>`
      select (count(*) filter(where role='CUSTOMER'))::int customers,
             (count(*) filter(where role='TRANSPORTER'))::int transporters
      from public."User"
      where "createdAt" >= (${from}::date::timestamp at time zone 'Europe/London')
        and "createdAt" < ((${today}::date+1)::timestamp at time zone 'Europe/London')
        and "accountStatus"='ACTIVE' and (("emailVerifiedAt" is not null and email !~* ${internal}) or ("verifiedMobile" is not null and "pendingEmail" is not null))`,
    prisma.$queryRaw<{since:string}[]>`select to_char(started_at at time zone 'Europe/London','YYYY-MM-DD HH24:MI') as since from mam_metrics.reporting`
  ])
  const total=rows.find(x=>[x.period,x.page,x.device,x.source,x.slot].every(v=>v===null))!
  const list=(key:'page'|'source'|'device')=>rows.filter(r=>r[key]&&r.views).map(r=>({
    label:key==='page'?pages[r.page as keyof typeof pages]:r[key],views:r.views,visitors:r.visitors
  }))
  const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/London',hour:'2-digit',hourCycle:'h23'}).format(new Date()))
  return {today,from,days,hour,since:meta[0].since,views:total.views,visitors:total.visitors,...accounts[0],
    pages:list('page'),sources:list('source'),devices:list('device'),
    series:rows.filter(x=>x.period).map(x=>({period:x.period,views:x.views,visitors:x.visitors})),
    adverts:rows.filter(x=>x.slot).map(x=>({slot:x.slot,brand:x.brand,seen:x.seen,clicks:x.clicks}))}
}
