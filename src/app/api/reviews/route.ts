import {NextResponse} from 'next/server';
import {z} from 'zod';
import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/auth';
import {mobileQaEnabled, reviewRequestAllowed} from '@/lib/mobile-qa-policy';
import {isReviewId, reviewActorAllowed, reviewTransporterId} from '@/lib/mobile-qa-review';

const schema = z.object({bookingId:z.string(), rating:z.number().int().min(1).max(5), body:z.string().max(2000).optional()});

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user || user.role !== 'CUSTOMER') return NextResponse.json({error:'Customer access required'}, {status:403});
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({error:'Invalid review'}, {status:400});
  const {bookingId, rating, body} = parsed.data;
  const reviewer = mobileQaEnabled();
  if (reviewer && (!reviewRequestAllowed(request.headers) || !reviewActorAllowed(user, 'CUSTOMER') || !isReviewId(bookingId, 'booking'))) {
    return NextResponse.json({error:'Choose a completed reviewer booking.'}, {status:403});
  }
  const booking = await prisma.booking.findFirst({where:{id:bookingId, customerId:user.id, status:'DELIVERED', customerConfirmedAt:{not:null}}});
  if (!booking) return NextResponse.json({error:'Confirm delivery before reviewing'}, {status:400});
  if (reviewer && (booking.transporterId !== reviewTransporterId || !isReviewId(booking.jobId, 'job') || !isReviewId(booking.quoteId, 'quote'))) {
    return NextResponse.json({error:'Reviewer booking required.'}, {status:403});
  }
  try {
    return NextResponse.json(await prisma.review.create({data:{bookingId:booking.id, customerId:user.id, transporterId:booking.transporterId, rating, body, verified:true}}));
  } catch {
    return NextResponse.json({error:'Review already submitted'}, {status:409});
  }
}
