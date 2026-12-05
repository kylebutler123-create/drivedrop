import {checkoutFixtureForCustomer} from '@/lib/mobile-qa-checkout';
import {reviewPaymentProvider,reviewPaymentRequest} from '@/lib/mobile-qa-review-payment';
import {isReviewId} from '@/lib/mobile-qa-review';
import {mobileQaEnabled,reviewRequestAllowed} from '@/lib/mobile-qa-policy';
import {availabilityForAccount} from '@/lib/price-visibility';
import {after,NextResponse} from 'next/server';
import {z} from 'zod';
import {currentUser} from '@/lib/auth';
import {apiError,parseJson} from '@/lib/api';
import {authoriseRequest} from '@/lib/booking-authorisation';
import {authorisationProvider} from '@/lib/booking-authorisation-provider';
import {stripeLivemode} from '@/lib/payment-runtime';
import {notifyAvailability} from '@/lib/availability-notifications';
export async function GET(r:Request){try{
 const quoteId=new URL(r.url).searchParams.get('quoteId')||'';
 let fixture;
 if(mobileQaEnabled()||isReviewId(quoteId,'quote')){
  const u=await currentUser();if(!u)return NextResponse.json({error:'Customer login required'},{status:403});
  if(isReviewId(quoteId,'quote')){
   if(!reviewRequestAllowed(r.headers))throw new Error('Forbidden');
   return NextResponse.json(await reviewPaymentProvider(u,quoteId));
  }
  fixture=checkoutFixtureForCustomer(u,quoteId,'quote');
 }
 return NextResponse.json({provider:authorisationProvider(fixture),testMode:!stripeLivemode()});
}catch(e){return apiError(e,'Payments unavailable');}}
export async function POST(r:Request){try{
 const user=await currentUser();if(!user)return NextResponse.json({error:'Login required'},{status:403});
 const {requestId}=await parseJson(r,z.object({requestId:z.string().min(1)}));
 if(isReviewId(requestId,'request')){
  if(!reviewRequestAllowed(r.headers))throw new Error('Forbidden');
  return NextResponse.json(availabilityForAccount(await reviewPaymentRequest(user,requestId),user.role));
 }
 const result=await authoriseRequest(user,requestId);
 if(!mobileQaEnabled()&&result.request.status==='AWAITING_TRANSPORTER')after(()=>notifyAvailability(requestId));
 return NextResponse.json({...availabilityForAccount(result.request,user.role),checkoutUrl:result.checkoutUrl});
}catch(e){return apiError(e,'Unable to authorise payment');}}
