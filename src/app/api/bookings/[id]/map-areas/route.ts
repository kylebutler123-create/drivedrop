import {NextResponse} from 'next/server';
import {currentUser} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {deliveryMapArea} from '@/lib/delivery-map-areas';
import {MOBILE_QA_ORIGIN, mobileQaEnabled, reviewRequestAllowed} from '@/lib/mobile-qa-policy';
import {isReviewId, reviewActorAllowed, reviewCustomerId, reviewTransporterId} from '@/lib/mobile-qa-review';
import {reviewMapAreas} from '@/lib/mobile-qa-review-locations';

const headers = {'Cache-Control': 'private, no-store'};

export async function GET(request: Request, {params}: {params: Promise<{id: string}>}) {
  const user = await currentUser();
  if (!user) return NextResponse.json({}, {status: 401, headers});
  if ((user.role !== 'CUSTOMER' && user.role !== 'TRANSPORTER') || user.accountStatus !== 'ACTIVE') {
    return NextResponse.json({}, {status: 403, headers});
  }
  const {id} = await params;
  const review=mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL === MOBILE_QA_ORIGIN;
  if (review && (!reviewRequestAllowed(request.headers) || !reviewActorAllowed(user) || !isReviewId(id,'booking'))) {
    return NextResponse.json({}, {status:403, headers});
  }
  const booking = await prisma.booking.findFirst({
    where: {...(user.role === 'CUSTOMER'
      ? {id, customerId: user.id}
      : {id, transporterId: user.id, status: {in: ['CONFIRMED', 'COLLECTION_SCHEDULED', 'COLLECTED', 'IN_TRANSIT', 'ARRIVING_SOON']}}),
      ...(review ? {customerId:reviewCustomerId, transporterId:reviewTransporterId} : {})},
    select: {job: {select: {collection: true, delivery: true}}},
  });
  if (!booking) return NextResponse.json({}, {status: 404, headers});
  try {
    const {collection, delivery} = booking.job;
    if (review) {
      const areas = reviewMapAreas(collection,delivery);
      return NextResponse.json(areas || {}, {status:areas ? 200 : 422, headers});
    }
    const start = deliveryMapArea(collection);
    const [a, b] = await Promise.all([start, collection === delivery ? start : deliveryMapArea(delivery)]);
    if (!a || !b) return NextResponse.json({}, {status: 422, headers});
    return NextResponse.json({collection: a, delivery: b}, {headers});
  } catch {
    return NextResponse.json({}, {status: 503, headers});
  }
}
