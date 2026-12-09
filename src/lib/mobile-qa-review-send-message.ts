import {NextResponse} from 'next/server';
import {prisma} from './prisma';
import {lockMessaging,messagingState} from './booking-message-safety';
import {newReviewId,reviewCustomerId,reviewTransporterId} from './mobile-qa-review';
import {reviewImageMaxBytes} from './mobile-qa-review-messages';
import {validateMessageImage} from './supabase-storage';

export async function sendReviewMessage(bookingId:string, senderId:string, body:string, files:File[]) {
  const attachments: {id:string; mimeType:string; uri:string}[] = [];
  for (const file of files) {
    if (file.size > reviewImageMaxBytes) return NextResponse.json({error:'Choose a smaller message picture.'},{status:400});
    const validated = await validateMessageImage(file);
    if (!validated.ok) return NextResponse.json({error:validated.error},{status:400});
    const content = Buffer.from(await file.arrayBuffer()).toString('base64');
    attachments.push({id:newReviewId('attachment'), mimeType:file.type, uri:'data:' + file.type + ';base64,' + content});
  }
  const message = await prisma.$transaction(async tx => {
    await lockMessaging(tx,reviewCustomerId);
    const peer = senderId === reviewCustomerId ? reviewTransporterId : reviewCustomerId;
    if (await messagingState(tx,senderId,peer) !== 'open') return null;
    const created = await tx.message.create({
      data:{id:newReviewId('message'), bookingId, senderId, body:body || 'Photo'},
      select:{id:true, body:true, createdAt:true, readAt:true, senderId:true, sender:{select:{name:true,role:true}}},
    });
    for (const image of attachments) {
      await tx.$executeRaw`INSERT INTO "MessageAttachment" ("id","messageId","storagePath","mimeType") VALUES (${image.id}, ${created.id}, ${image.uri}, ${image.mimeType})`;
    }
    return created;
  });
  if (!message) return NextResponse.json({error:'Messaging is paused between these accounts.'},{status:403});
  return NextResponse.json({...message,attachments:attachments.map(({id,mimeType})=>({id,mimeType}))},
    {status:201,headers:{'Cache-Control':'no-store'}});
}
