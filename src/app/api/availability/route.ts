import {after,NextResponse} from 'next/server';
import {z} from 'zod';
import {currentUser} from '@/lib/auth';
import {prisma} from '@/lib/prisma';
import {apiError,parseJson} from '@/lib/api';
import {respondToRequest,reconcileRequest} from '@/lib/booking-authorisation';
import {lockJob,closeExpired} from '@/lib/availability';
import {paymentEnvironment} from '@/lib/booking-authorisation-provider';
import {notifyAvailability} from '@/lib/availability-notifications';
import {availabilityForAccount} from '@/lib/price-visibility';
import {mobileQaCheckoutConfigured,mobileQaCheckoutCustomer,mobileQaCheckoutFixtures} from '@/lib/mobile-qa-checkout';
import {isReviewId} from '@/lib/mobile-qa-review';
import {respondToReviewPayment} from '@/lib/mobile-qa-review-payment';
import {mobileQaEnabled,reviewRequestAllowed} from '@/lib/mobile-qa-policy';
export const dynamic='force-dynamic';
export async function GET(){try{
 const u=await currentUser();if(!u||!['CUSTOMER','TRANSPORTER'].includes(u.role))return NextResponse.json({error:'Login required'},{status:403});
 const owner=u.role==='CUSTOMER'?{customerId:u.id}:{transporterId:u.id};
 // Only the designated test customer can reconcile the two disposable requests.
 if(mobileQaEnabled() && mobileQaCheckoutConfigured() && u.role==='CUSTOMER' && u.id===mobileQaCheckoutCustomer){
  const pending=await prisma.availabilityRequest.findMany({where:{customerId:u.id,id:{in:mobileQaCheckoutFixtures.map(f=>f.requestId)},status:'AWAITING_AUTHORISATION',checkoutSessionId:{not:null}},select:{id:true}});
  for(const row of pending)await reconcileRequest(row.id);
 }else if(!mobileQaEnabled()){
 const pending=await prisma.availabilityRequest.findMany({where:{...owner,OR:[{activeJobId:{not:null}},{paymentState:'RELEASE_PENDING'}]},select:{id:true,jobId:true,status:true,paymentEnvironment:true},take:100});
 for(const row of pending){
  if(row.paymentEnvironment&&row.paymentEnvironment!==paymentEnvironment())continue;
  try{await prisma.$transaction(async tx=>{await lockJob(tx,row.jobId);await closeExpired(tx,row.jobId,new Date());});const next=await reconcileRequest(row.id);if(next.status!==row.status)after(()=>notifyAvailability(row.id));}catch{ /* Keep pending operations visible for retry/reconciliation. */ }
 }
 }
 const rows=await prisma.availabilityRequest.findMany({where:{...owner,...(u.role==='TRANSPORTER'?{status:{not:'AWAITING_AUTHORISATION'}}:{})},include:{quote:{select:{status:true}},job:{select:{id:true,vehiclePhotoPath:true,vehicleMake:true,vehicleModel:true,collection:true,delivery:true,running:true,status:true,quotes:{where:{status:'PENDING',OR:[{expiresAt:null},{expiresAt:{gt:new Date()}}]},select:{id:true}}}}},orderBy:{createdAt:'desc'},take:100});
 const ids=[...new Set(rows.flatMap(r=>[r.customerId,r.transporterId]))];
 const users=await prisma.user.findMany({where:{id:{in:ids}},select:{id:true,name:true,transporterVerification:{select:{businessName:true}}}});
 return NextResponse.json(rows.map(({job,quote,...r})=>availabilityForAccount({...r,job:{...job,quotes:undefined,availableQuoteCount:job.quotes.length,selectedQuoteStatus:quote.status},customerName:users.find(u=>u.id===r.customerId)?.name,transporterName:users.find(u=>u.id===r.transporterId)?.transporterVerification?.businessName||users.find(u=>u.id===r.transporterId)?.name},u.role)),{headers:{'Cache-Control':'no-store'}});
}catch(e){return apiError(e,'Unable to load confirmation requests');}}
const S=z.object({requestId:z.string().min(1),action:z.enum(['CONFIRM','DECLINE','WITHDRAW'])});
export async function PATCH(r:Request){try{const u=await currentUser();if(!u)return NextResponse.json({error:'Login required'},{status:403});const d=await parseJson(r,S);
 if(mobileQaEnabled()||isReviewId(d.requestId,'request')){
  if(!reviewRequestAllowed(r.headers))throw new Error('Forbidden');
  const request=await respondToReviewPayment(u,d.requestId,d.action);
  return NextResponse.json(availabilityForAccount(request,u.role));
 }
 const result=await respondToRequest(u,d.requestId,d.action);if(result.changed)after(()=>notifyAvailability(result.request.id));return NextResponse.json(availabilityForAccount(result.request,u.role));}catch(e){return apiError(e,'Unable to update confirmation request');}}
