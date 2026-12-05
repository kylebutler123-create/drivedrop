import {NextRequest, NextResponse} from 'next/server';
import {currentUser} from './auth';
import {MOBILE_QA_ORIGIN, mobileQaEnabled, reviewRequestAllowed} from './mobile-qa-policy';
import {reviewActorAllowed} from './mobile-qa-review';
import {reviewDepots} from './mobile-qa-review-locations';

export async function reviewerAddressResponse(request: NextRequest, action: 'search' | 'resolve') {
  if (!mobileQaEnabled() && process.env.NEXT_PUBLIC_APP_URL !== MOBILE_QA_ORIGIN) return null;
  if (!reviewRequestAllowed(request.headers) || !reviewActorAllowed(await currentUser(), 'CUSTOMER')) {
    return NextResponse.json({error: 'Reviewer customer sign-in required.'}, {status: 403});
  }

  const params = request.nextUrl.searchParams;
  if (action === 'search') {
    const query = params.get('q')?.trim().toLowerCase() || '';
    const matches = query.length >= 3 ? reviewDepots.filter(row => row.address.toLowerCase().includes(query)) : [];
    return NextResponse.json({hits: matches.map(row => ({id: row.id, suggestion: row.address}))});
  }

  const row = reviewDepots.find(row => row.id === params.get('id'));
  return row ? NextResponse.json({address: row.address, postcode: row.postcode}) :
    NextResponse.json({error: 'Test address not found.'}, {status: 404});
}
