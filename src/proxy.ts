import {NextRequest,NextResponse} from 'next/server'

// Only the new marketplace handles new work. Keep recovery, receipts and
// scheduled maintenance accessible without routing a request to old checkout.
const api=new Set(['market','auth/login','auth/logout','auth/password-reset','account/password','account/close','account/deletion-status','cron/daily-job-summary','cron/expire-quote-requests','cron/account-erasure-storage','cron/booking-authorisations','stripe/webhook','webhooks/stripe'])
export function proxy(req:NextRequest){
 const p=req.nextUrl.pathname.replace(/\/+$/,'')||'/'
 if(p.startsWith('/api/')){
  if(api.has(p.slice(5)))return NextResponse.next()
  return NextResponse.json({error:'MoveAMotor has changed. Open moveamotor.co.uk to continue.'},{status:410})
 }
 if(p.startsWith('/_next/')||p.startsWith('/market/')||p==='/market'||p==='/delete-account/receipt'||/\.(?:xml|txt|ico|webp|png|jpg|svg|woff2?|ttf|webmanifest)$/i.test(p))return NextResponse.next()
 const url=req.nextUrl.clone()
 url.pathname='/market'
 url.searchParams.set('entry',p)
 return NextResponse.rewrite(url)
}
export const config={matcher:['/((?!_next/static|_next/image).*)']}
