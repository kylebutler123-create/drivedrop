import {isReviewId} from '@/lib/mobile-qa-review';
import {readReviewProof} from '@/lib/mobile-qa-review-delivery';
import {NextResponse} from 'next/server';
import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/auth';
import {downloadEvidenceFile} from '@/lib/supabase-storage';
import {mobileQaEnabled,mobileQaConfigurationValid,mobileQaHostAllowed,MOBILE_QA_ORIGIN} from '@/lib/mobile-qa-policy';
import {qaEvidence,qaEvidenceConfigured} from '@/lib/mobile-qa-evidence';

export async function GET(request:Request,context:{params:Promise<{id:string}>}) {
  const user = await currentUser();
  if (!user) return NextResponse.json({error:'Authentication required'},{status:401});
  const {id} = await context.params;
  const qa = mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL === MOBILE_QA_ORIGIN;
  if (qa && isReviewId(id,'proof')) return readReviewProof(request,user,id);
  if (qa && (!mobileQaConfigurationValid() || !mobileQaHostAllowed(request.headers) || !qaEvidenceConfigured() ||
    id !== qaEvidence.id || ![qaEvidence.customerId,qaEvidence.uploaderId].includes(user.id))) {
    return NextResponse.json({error:'Access denied'},{status:403});
  }
  const evidence = await prisma.evidence.findUnique({where:{id},include:{booking:{select:{customerId:true,transporterId:true}}}});
  if (!evidence) return NextResponse.json({error:'Photo not found'},{status:404});
  const booking = evidence.booking;
  const allowed = user.role === 'ADMIN' || booking.customerId === user.id || booking.transporterId === user.id;
  if (!allowed || (qa && (evidence.bookingId !== qaEvidence.bookingId || evidence.imageUrl !== qaEvidence.path ||
    evidence.uploaderId !== qaEvidence.uploaderId || evidence.type !== qaEvidence.type ||
    booking.customerId !== qaEvidence.customerId || booking.transporterId !== qaEvidence.uploaderId))) {
    return NextResponse.json({error:'Access denied'},{status:403});
  }
  const stored = await downloadEvidenceFile(evidence.imageUrl);
  if (!stored.ok || !stored.body) return NextResponse.json({error:'Unable to retrieve photo'},{status:502});
  return new Response(stored.body,{headers:{
    'Content-Type':stored.headers.get('content-type') || 'application/octet-stream',
    'Cache-Control':'private, no-store','Content-Disposition':'inline','X-Content-Type-Options':'nosniff',
  }});
}
