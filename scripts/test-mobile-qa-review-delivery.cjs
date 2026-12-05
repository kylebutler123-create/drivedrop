const {test} = require('node:test');
const assert = require('node:assert/strict');
const {PrismaClient} = require('@prisma/client');
const load = require('jiti').createJiti(__filename);
const {newReviewId,reviewTransporterId,reviewCustomerId} = load('../src/lib/mobile-qa-review.ts');
const {qaReviewerDeliveryWriteAllowed:allow,reviewCollectionUpdate,reviewDeliveryUpdate} = load('../src/lib/mobile-qa-review-delivery-guard.ts');

test('proof SQL only updates the isolated reviewer pair and typed handover fields', async () => {
  const id = newReviewId('booking'), date = new Date();
  const client = new PrismaClient().$extends({query:{$allOperations:({model,operation,args}) => {
    assert.ok(allow(model,operation,args),'blocked');
    return Promise.resolve(1);
  }}});
  try {
    await client.$executeRaw(reviewCollectionUpdate(id,'Reviewer','NO_DAMAGE','',date));
    await client.$executeRaw(reviewDeliveryUpdate(id,'Recipient','',date,null));
    await client.$executeRaw(reviewDeliveryUpdate(id,'Recipient','',date,{latitude:51,longitude:-1,accuracyMeters:9,capturedAt:date}));
    await assert.rejects(client.$executeRaw(reviewCollectionUpdate('qa-booking-active-a','Reviewer','NO_DAMAGE','',date)),/blocked/);
    await assert.rejects(client.$executeRaw(reviewCollectionUpdate(id,'Reviewer','PENDING','',date)),/blocked/);
    await assert.rejects(client.$executeRaw(reviewDeliveryUpdate(id,'Recipient','',date,{latitude:91,longitude:12,accuracyMeters:2,capturedAt:date})),/blocked/);
    await assert.rejects(client.$executeRaw`UPDATE "Booking" SET "status"='DELIVERED' WHERE "id"=${id}`,/blocked/);
  } finally {await client.$disconnect();}
});

test('proof files, tracking, refunds and confirmation are scoped to the simulated actors and records', () => {
  const bookingId = newReviewId('booking'), proofId = newReviewId('proof'), paymentId = newReviewId('payment');
  const data = {bookingId,id:proofId,uploaderId:reviewTransporterId,type:'DELIVERY',imageUrl:'data:image/png;base64,iVBORw0KGgo=',note:'__POD_SIGNATURE__'};
  const photo = update => allow('Evidence','create',{data:{...data,...update},select:{id:true}});
  assert.ok(photo({}));assert.ok(!photo({bookingId:'qa-booking-active-a'}));
  assert.ok(!photo({uploaderId:reviewCustomerId}));assert.ok(!photo({imageUrl:'https://example.invalid/photo'}));
  assert.ok(!photo({imageUrl:'data:image/png;base64,SGVsbG8='}));assert.ok(!photo({note:'__POC_SIGNATURE__'}));
  const tracking = update=>allow('TrackingEvent','create',{data:{bookingId,status:'IN_TRANSIT',actorId:reviewTransporterId,note:'Fictional collection',...update}});
  assert.ok(tracking({}));assert.ok(!tracking({actorId:reviewCustomerId}));assert.ok(!tracking({bookingId:'qa-booking-active-a'}));
  const payout = update=>allow('FinanceEvent','create',{data:{paymentId,type:'PAYOUT_READY',actorId:reviewCustomerId,note:'Test confirmation',amountPence:26000,...update}});
  assert.ok(payout({}));assert.ok(!payout({paymentId:'test-payment-a'}));assert.ok(!payout({type:'PAYOUT_PAID'}));
  assert.ok(!allow('BookingPayment','update',{where:{id:paymentId},data:{payoutStatus:'PAID'}}));
});
