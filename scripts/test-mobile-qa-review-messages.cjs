const {test} = require('node:test');
const assert = require('node:assert/strict');
const {PrismaClient} = require('@prisma/client');
const load = require('jiti').createJiti(__filename);
const {newReviewId,reviewCustomerId,reviewTransporterId} = load('../src/lib/mobile-qa-review.ts');
const {reviewMessageWriteAllowed,reviewConversationAllowed,reviewImageUriValid} = load('../src/lib/mobile-qa-review-messages.ts');
const customer = {id:reviewCustomerId,role:'CUSTOMER'};
const transporter = {id:reviewTransporterId,role:'TRANSPORTER'};
const booking = {id:newReviewId('booking'),customerId:customer.id,transporterId:transporter.id};

test('only the reviewer pairing can exchange messages on its new and seeded bookings', () => {
  for (const actor of [customer,transporter]) {
    assert.equal(reviewConversationAllowed(actor, booking), true);
    assert.equal(reviewConversationAllowed(actor, {...booking,id:'qa-booking-active-a'}), true);
    assert.equal(reviewConversationAllowed(actor, {...booking,id:'qa-booking-active-b'}), false);
    assert.equal(reviewConversationAllowed(actor, {...booking,transporterId:'qa-transporter-b'}), false);
    assert.equal(reviewConversationAllowed(actor, {...booking,customerId:'qa-customer-b'}), false);
    assert.equal(reviewConversationAllowed({...actor,role:'ADMIN'},booking),false);
    assert.equal(reviewConversationAllowed({...actor,id:actor.id.replace(/a$/,'b')},booking),false);
  }
});

test('DB guard permits bounded, paired reviewer messages, read receipts and per-user inbox changes', () => {
  const row = {id:newReviewId('message'),bookingId:booking.id,senderId:customer.id,body:'Review delivery'};
  const allow = data => reviewMessageWriteAllowed('Message','create',{data});
  assert.equal(allow(row), true);
  for (const fields of [{id:'other'}, {senderId:'qa-customer-b'}, {bookingId:'qa-booking-active-b'},
    {body:''}, {body:'a'.repeat(2001)}, {sender:{update:{name:'other'}}}]) assert.equal(allow({...row,...fields}),false);
  const where = {bookingId:booking.id,senderId:transporter.id,readAt:null};
  const markRead = (filter,data={readAt:new Date()})=>reviewMessageWriteAllowed('Message','updateMany',{where:filter,data});
  assert.equal(markRead(where),true);
  assert.equal(markRead({...where,senderId:{not:customer.id}}),false);
  assert.equal(markRead({...where,bookingId:'qa-booking-active-b'}),false);
  assert.equal(markRead(where,{body:'replacement'}),false);
  const when=new Date(), key={bookingId:booking.id,userId:customer.id};
  const hide = create=>reviewMessageWriteAllowed('ConversationInboxState','upsert',{
    where:{bookingId_userId:key},update:{hiddenAt:when},create});
  assert.equal(hide({...key,hiddenAt:new Date(when)}),true);
  assert.equal(hide({...key,userId:transporter.id,hiddenAt:when}),false);
});

test('Prisma attachment writes are limited to the private reviewer data URI and parameterised insert',async ()=>{
  const client = new PrismaClient().$extends({query:{$allOperations:({model,operation,args})=>{
    assert.ok(reviewMessageWriteAllowed(model,operation,args),'review attachment blocked');
    return Promise.resolve(1);
  }}});
  const id=newReviewId('attachment'), msg=newReviewId('message'), type='image/png', uri='data:image/png;base64,iVBORw0KGgo=';
  const insert=(messageId,value,mime)=>client.$executeRaw`INSERT INTO "MessageAttachment" ("id","messageId","storagePath","mimeType") VALUES (${id}, ${messageId}, ${value}, ${mime})`;
  try {
    assert.equal(await insert(msg,uri,type),1);
    await assert.rejects(insert('qa-message-transporter-b',uri,type),/blocked/);
    await assert.rejects(insert(msg,'https://other.test/image',type),/blocked/);
    await assert.rejects(insert(msg,'data:image/png;base64,SGVsbG8=',type),/blocked/);
    await assert.rejects(insert(msg,uri,'text/html'),/blocked/);
    await assert.rejects(client.$executeRaw`DELETE FROM "MessageAttachment" WHERE "id"=${id}`,/blocked/);
    assert.equal(reviewImageUriValid('data:image/png;base64,'+'a'.repeat(1_200_004),type),false);
  } finally {await client.$disconnect();}
});
