import {NextResponse} from 'next/server';
import {prisma} from '@/lib/prisma';
import {currentUser} from '@/lib/auth';
import {z} from 'zod';
import {mobileQaEnabled, reviewRequestAllowed} from '@/lib/mobile-qa-policy';
import {reviewActorAllowed,reviewCustomerId,reviewTransporterId} from '@/lib/mobile-qa-review';
import {reviewConversationAllowed} from '@/lib/mobile-qa-review-messages';
import {sendReviewMessage} from '@/lib/mobile-qa-review-send-message';
import {bookingAccess as access, lockMessaging, messagingState} from '@/lib/booking-message-safety';
import {randomUUID} from 'crypto';
import {createNotificationSafely} from '@/lib/notifications';
import {createMessageStoragePath,uploadMessageImage,validateMessageImage,removeStorageObjects,MESSAGE_BUCKET} from '@/lib/supabase-storage';

const R=z.object({bookingId:z.string().min(1)});
function reviewWriteDenied(r: Request, user: {id:string;role:string}) {
 return mobileQaEnabled() && (!reviewRequestAllowed(r.headers) || !reviewActorAllowed(user));
}
function otherSender(u:{id:string}) {
 if (!mobileQaEnabled()) return {not:u.id};
 return u.id === reviewCustomerId ? reviewTransporterId : reviewCustomerId;
}
async function attachmentsFor(messageIds:string[]){if(!messageIds.length)return new Map<string,any[]>();const rows=await prisma.$queryRawUnsafe<Array<{id:string,messageId:string,mimeType:string,createdAt:Date}>>(`SELECT "id","messageId","mimeType","createdAt" FROM "MessageAttachment" WHERE "messageId" IN (${messageIds.map((_,i)=>`$${i+1}`).join(',')}) ORDER BY "createdAt" ASC`,...messageIds);const map=new Map<string,any[]>();for(const row of rows){const list=map.get(row.messageId)||[];list.push({id:row.id,mimeType:row.mimeType,createdAt:row.createdAt});map.set(row.messageId,list)}return map}

export async function GET(r:Request){
 const u=await currentUser();if(!u)return NextResponse.json({error:'Unauthorized'},{status:401});const bookingId=new URL(r.url).searchParams.get('bookingId');if(!bookingId)return NextResponse.json({error:'Booking is required'},{status:400});const booking=await access(bookingId,u);if(!booking)return NextResponse.json({error:'Forbidden'},{status:403});
 const peer = u.id === booking.customerId ? booking.transporterId : booking.customerId;
 const state = u.role === 'ADMIN' ? 'open' : await messagingState(prisma,u.id,peer);
 const messages=await prisma.message.findMany({where:{bookingId},select:{id:true,body:true,createdAt:true,readAt:true,senderId:true,sender:{select:{name:true,role:true}}},orderBy:{createdAt:'asc'}});const map=await attachmentsFor(messages.map(m=>m.id));return NextResponse.json(messages.map(m=>({...m,attachments:map.get(m.id)||[]})),{headers:{'Cache-Control':'no-store, max-age=0','X-Booking-Messaging':state}});
}

export async function POST(r:Request){
 const u=await currentUser();if(!u)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(reviewWriteDenied(r,u))return NextResponse.json({error:'Forbidden'},{status:403});
 const form=await r.formData();const bookingId=String(form.get('bookingId')||'');const requestedRecipientId=String(form.get('recipientId')||'').trim();const body=String(form.get('body')||'').trim();const files=form.getAll('images').filter((x):x is File=>x instanceof File&&x.size>0);
 if(!bookingId)return NextResponse.json({error:'Booking is required'},{status:400});if(body.length>2000)return NextResponse.json({error:'Message must be 2000 characters or fewer'},{status:400});if(!body&&!files.length)return NextResponse.json({error:'Write a message or add a picture'},{status:400});if(files.length>4)return NextResponse.json({error:'You can attach up to 4 pictures per message'},{status:400});
 const booking=await access(bookingId,u);if(!booking)return NextResponse.json({error:'Forbidden'},{status:403});
 if(mobileQaEnabled()){
  if(!reviewConversationAllowed(u,booking))return NextResponse.json({error:'Forbidden'},{status:403});
  return sendReviewMessage(booking.id,u.id,body,files);
 }
 const recipientId=u.role==='ADMIN'?(requestedRecipientId&&(requestedRecipientId===booking.customerId||requestedRecipientId===booking.transporterId)?requestedRecipientId:null):u.id===booking.customerId?booking.transporterId:u.id===booking.transporterId?booking.customerId:null;if(u.role==='ADMIN'&&requestedRecipientId&&!recipientId)return NextResponse.json({error:'Invalid message recipient'},{status:400});
 const cannotSend = () => NextResponse.json({error:'Messaging is paused between these accounts.'},{status:403});
 if (u.role !== 'ADMIN' && recipientId && await messagingState(prisma,u.id,recipientId) !== 'open') return cannotSend();
 const valid:{file:File,extension:string}[]=[];for(const file of files){const v=await validateMessageImage(file);if(!v.ok)return NextResponse.json({error:v.error},{status:400});valid.push({file,extension:v.extension})}
 const uploads:{id:string,path:string,mimeType:string}[]=[];
 async function discardUploads() {
  if (!uploads.length) return;
  try {
   const response = await removeStorageObjects(MESSAGE_BUCKET,uploads.map(image=>image.path));
   if (!response.ok) console.error('Could not clean up unsent message pictures');
  } catch { console.error('Could not clean up unsent message pictures'); }
 }
 try {
  for(const item of valid) {
   const path=createMessageStoragePath(bookingId,u.id,item.extension);
   await uploadMessageImage(path,item.file);
   uploads.push({id:randomUUID(),path,mimeType:item.file.type});
  }
 } catch {
  await discardUploads();
  return NextResponse.json({error:'The image could not be uploaded. Your message has not been sent.'},{status:502});
 }
 const message = await prisma.$transaction(async tx => {
  if (u.role !== 'ADMIN' && recipientId) {
   await lockMessaging(tx,booking.customerId);
   if (await messagingState(tx,u.id,recipientId) !== 'open') return null;
  }
  const created = await tx.message.create({data:{bookingId,body:body||'Photo',senderId:u.id},select:{id:true,body:true,createdAt:true,readAt:true,senderId:true,sender:{select:{name:true,role:true}}}});
  for(const a of uploads) await tx.$executeRaw`INSERT INTO "MessageAttachment" ("id","messageId","storagePath","mimeType","createdAt") VALUES (${a.id},${created.id},${a.path},${a.mimeType},CURRENT_TIMESTAMP)`;
  return created;
 });
 if (!message) { await discardUploads(); return cannotSend(); }
 if(recipientId){const vehicle=`${booking.job.vehicleMake} ${booking.job.vehicleModel}`.trim();await createNotificationSafely({userId:recipientId,type:'MESSAGE',title:'New booking message',body:`${u.name} sent you ${uploads.length?'a message with a picture':'a message'} about the ${vehicle}.`,href:'/messages'})}
 return NextResponse.json({...message,attachments:uploads.map(a=>({id:a.id,mimeType:a.mimeType}))},{status:201,headers:{'Cache-Control':'no-store, max-age=0'}});
}

export async function PATCH(r:Request){
 const u=await currentUser();if(!u)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(reviewWriteDenied(r,u))return NextResponse.json({error:'Forbidden'},{status:403});
 const x=R.safeParse(await r.json());if(!x.success)return NextResponse.json({error:'Invalid request'},{status:400});
 const booking=await access(x.data.bookingId,u);
 if(!booking||(mobileQaEnabled()&&!reviewConversationAllowed(u,booking)))return NextResponse.json({error:'Forbidden'},{status:403});
 const result=await prisma.message.updateMany({where:{bookingId:booking.id,senderId:otherSender(u),readAt:null},data:{readAt:new Date()}});
 return NextResponse.json({updated:result.count});
}

export async function DELETE(r:Request){
 const u=await currentUser();if(!u)return NextResponse.json({error:'Unauthorized'},{status:401});
 if(reviewWriteDenied(r,u))return NextResponse.json({error:'Forbidden'},{status:403});
 const x=R.safeParse(await r.json().catch(()=>null));if(!x.success)return NextResponse.json({error:'Invalid request'},{status:400});
 const booking=await access(x.data.bookingId,u);if(!booking||(mobileQaEnabled()&&!reviewConversationAllowed(u,booking)))return NextResponse.json({error:'Forbidden'},{status:403});
 const hiddenAt=new Date();
 await prisma.$transaction([
  prisma.conversationInboxState.upsert({where:{bookingId_userId:{bookingId:x.data.bookingId,userId:u.id}},update:{hiddenAt},create:{bookingId:x.data.bookingId,userId:u.id,hiddenAt}}),
  prisma.message.updateMany({where:{bookingId:x.data.bookingId,senderId:otherSender(u),readAt:null},data:{readAt:hiddenAt}})
 ]);
 return NextResponse.json({hidden:true},{headers:{'Cache-Control':'no-store, max-age=0'}});
}
