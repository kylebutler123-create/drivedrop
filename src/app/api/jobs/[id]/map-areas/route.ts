import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {openQuoteRequestsWhere} from '@/lib/job-expiry';
import {mapAreasResponse} from '@/lib/map-areas-response';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const user=await currentUser();
  if (!user || !['TRANSPORTER','ADMIN'].includes(user.role)) return new Response(null,{status:403});
  const {id}=await params;
  const job=await prisma.transportJob.findFirst({where:{id,...openQuoteRequestsWhere()},select:{collection:true,delivery:true}});
  if (!job) return NextResponse.json({}, {status:404});
  return mapAreasResponse(job);
}
