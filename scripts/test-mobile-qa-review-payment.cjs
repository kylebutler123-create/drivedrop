const assert = require('node:assert/strict');
const test = require('node:test');
const {PrismaClient} = require('@prisma/client');
const load = require('jiti').createJiti(__filename);
const {newReviewId,reviewCustomerId,reviewTransporterId} = load('../src/lib/mobile-qa-review.ts');
const {reviewPaymentQueryAllowed:allowed} = load('../src/lib/mobile-qa-review-payment-policy.ts');

const id=newReviewId('request'), quoteId=newReviewId('quote'), jobId=newReviewId('job');
const paymentId=newReviewId('payment'), bookingId=newReviewId('booking');
const pricePence=10001, total=11001, now=new Date();
const request={id,jobId,activeJobId:jobId,quoteId,customerId:reviewCustomerId,transporterId:reviewTransporterId,
  pricePence,authorisedAmountPence:total,status:'AWAITING_TRANSPORTER',paymentState:'AUTHORISED',paymentProvider:'TEST',
  paymentEnvironment:'preview',paymentIntentId:'test_auth_'+id,collectionDate:now,collectionFrom:null,collectionUntil:null,
  respondBy:new Date(+now+3600000),authorisationExpiresAt:new Date(+now+7*86400000)};
const payment={id:paymentId,transportValuePence:total,depositPence:total,transporterProceedsPence:pricePence,
  platformFeePence:total-pricePence,remainingBalancePence:0,status:'PAID',paidPence:total,provider:'TEST',providerReference:'test_auth_'+id};
const booking={id:bookingId,jobId,quoteId,customerId:reviewCustomerId,transporterId:reviewTransporterId,
  agreedPricePence:pricePence,status:'CONFIRMED',payment:{create:payment}};

test('review authorisations and captures only record simulated payments for the reviewer pair',()=>{
  const authorise=(changes={})=>allowed('AvailabilityRequest','create',{data:{...request,...changes}});
  const capture=(bookingChanges={},paymentChanges={})=>allowed('Booking','create',{data:{...booking,
    payment:{create:{...payment,...paymentChanges}},...bookingChanges},include:{payment:true}});
  assert.equal(authorise(),true);
  assert.equal(capture(),true);
  for(const changes of [{jobId:'qa-job-active-a'},{transporterId:'qa-transporter-b'},{customerId:'qa-customer-b'},
    {paymentProvider:'STRIPE'},{paymentEnvironment:'production'},{paymentIntentId:'pi_external'},
    {authorisedAmountPence:total-1},{pricePence:1},{respondBy:request.authorisationExpiresAt},{checkoutSessionId:'example'}]){
    assert.equal(authorise(changes),false);
  }
  for(const changes of [{id:'another-booking'},{jobId:'qa-job-active-a'},{transporterId:'qa-transporter-b'},
    {customerId:'qa-customer-b'},{trackingEvents:{create:[]}}]) assert.equal(capture(changes),false);
  for(const changes of [{id:'another-payment'},{provider:'STRIPE'},{providerReference:'pi_external'},
    {transporterProceedsPence:total},{paidPence:0},{events:{create:[]}}]) assert.equal(capture({},changes),false);
});

test('void and confirmation writes cannot change another booking or the amount',()=>{
  const where={id};
  const update=(data,filter=where)=>allowed('AvailabilityRequest','update',{where:filter,data});
  const captured={status:'BOOKED',paymentState:'CAPTURED',bookingId,activeJobId:null};
  assert.equal(update(captured),true);
  assert.equal(update({...captured,bookingId:'qa-booking-active-a'}),false);
  assert.equal(update(captured,{id:'qa-phone-checkout-request-android'}),false);
  assert.equal(update({status:'DECLINED',paymentState:'RELEASED',activeJobId:null}),true);
  assert.equal(update({status:'WITHDRAWN',paymentState:'RELEASED',activeJobId:null}),true);
  assert.equal(update({status:'CAPTURING',paymentState:'CAPTURE_PENDING',confirmedAt:now}),true);
  assert.equal(update({...captured,pricePence:1}),false);
  assert.equal(allowed('BookingPayment','update',{where:{id:paymentId},data:{paidPence:5}}),false);
});

test('Prisma job locking is bound to the exact reviewer namespace',async()=>{
  const db=new PrismaClient().$extends({query:{$allOperations:({model,operation,args})=>{
    assert.ok(allowed(model,operation,args),'review job lock rejected');
    return Promise.resolve([{id:jobId}]);
  }}});
  const lock=id=>db.$queryRaw`SELECT "id" FROM "TransportJob" WHERE "id"=${id} FOR UPDATE`;
  try{
    assert.deepEqual(await lock(jobId),[{id:jobId}]);
    await assert.rejects(lock('qa-phone-checkout-job-android'),/lock rejected/);
    await assert.rejects(db.$queryRaw`SELECT "id" FROM "TransportJob" FOR UPDATE`,/lock rejected/);
  }finally{await db.$disconnect();}
});
