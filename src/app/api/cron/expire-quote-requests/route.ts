import {NextResponse} from 'next/server';
import {prisma} from '@/lib/prisma';
import {openQuoteRequestsWhere} from '@/lib/job-expiry';

export const dynamic='force-dynamic';

// Compatibility endpoint for the existing schedule. Expiry is evaluated on reads;
// requests and quotes are retained, and no booking or financial record is changed.
export async function GET(request:Request){
 if(!process.env.CRON_SECRET||request.headers.get('authorization')!=='Bearer '+process.env.CRON_SECRET)return new NextResponse('Unauthorized',{status:401})
 await prisma.marketCode.deleteMany({where:{expires:{lt:new Date()}}});
 // Expire short-lived reporting data with the nightly housekeeping run.
 if(process.env.VERCEL_ENV==='production'){
  await prisma.$executeRaw`delete from mam_metrics.events where day < (now() at time zone 'Europe/London')::date - 29`
   .catch(()=>console.error('Website data expiry failed'))
 }
 const expired=await prisma.transportJob.count({where:{status:{in:['OPEN','QUOTED']},NOT:openQuoteRequestsWhere()}});
 return NextResponse.json({ok:true,expired,deleted:0,historyPreserved:true});
}
