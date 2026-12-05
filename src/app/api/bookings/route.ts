import {authoriseReviewQuote} from '@/lib/mobile-qa-review-payment';
import {isReviewId} from '@/lib/mobile-qa-review';
import {mobileQaEnabled,reviewRequestAllowed} from '@/lib/mobile-qa-policy';
import {availabilityForAccount} from '@/lib/price-visibility';
import {after,NextResponse} from 'next/server';
import {z} from 'zod';
import {currentUser} from '@/lib/auth';
import {apiError,parseJson} from '@/lib/api';
import {selectQuote} from '@/lib/availability';
import {authoriseRequest} from '@/lib/booking-authorisation';
import {notifyAvailability} from '@/lib/availability-notifications';
const S=z.object({quoteId:z.string().min(1),collectionFrom:z.string().optional(),collectionUntil:z.string().optional()});
export async function POST(r:Request){try{
 const u=await currentUser();if(!u||u.role!=='CUSTOMER')return NextResponse.json({error:'Customer login required'},{status:403});
 const d=await parseJson(r,S);
 if(isReviewId(d.quoteId,'quote')){
  if(!reviewRequestAllowed(r.headers))throw new Error('Forbidden');
  const result=await authoriseReviewQuote(u,d.quoteId,d);
  return NextResponse.json(availabilityForAccount(result.request,u.role),{status:result.created?201:200});
 }
 const result=await selectQuote(u,d.quoteId,d);
 const authorised=await authoriseRequest(u,result.request.id);
 if(!mobileQaEnabled()&&authorised.request.status==='AWAITING_TRANSPORTER'&&result.created)after(()=>notifyAvailability(result.request.id));
 return NextResponse.json({...availabilityForAccount(authorised.request,u.role),checkoutUrl:authorised.checkoutUrl},{status:result.created?201:200});
}catch(e){return apiError(e,'Unable to request transporter availability');}}
