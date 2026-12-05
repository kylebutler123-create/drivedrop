import {NextResponse} from 'next/server';
import {lockJob} from './availability';
import {mobileQaEnabled, MOBILE_QA_ORIGIN, reviewRequestAllowed} from './mobile-qa-policy';
import {isReviewId, newReviewId, reviewActorAllowed, reviewCustomerId, reviewTransporterId} from './mobile-qa-review';
import {type DeliveryLocation, proofMimePrefix, reviewProofMaxBytes, reviewCollectionUpdate, reviewDeliveryUpdate} from './mobile-qa-review-delivery-guard';
import {prisma} from './prisma';

export const reviewDeliveryEnvironment = () => mobileQaEnabled() || process.env.NEXT_PUBLIC_APP_URL === MOBILE_QA_ORIGIN;

export function reviewDeliveryDenied(request: Request, user: {id:string; role:string}, bookingId:string) {
  return reviewDeliveryEnvironment() && (!reviewRequestAllowed(request.headers) || !reviewActorAllowed(user) || !isReviewId(bookingId,'booking'));
}

export function reviewDeliveryPair(booking:{id:string;jobId:string;quoteId:string;customerId:string;transporterId:string;payment?:{id:string;provider:string}|null}) {
  return isReviewId(booking.id,'booking') && isReviewId(booking.jobId,'job') && isReviewId(booking.quoteId,'quote') &&
    booking.customerId === reviewCustomerId && booking.transporterId === reviewTransporterId &&
    isReviewId(booking.payment?.id,'payment') && booking.payment?.provider === 'TEST';
}

type Report = {type:'COLLECTION'; releasedBy:string; condition:string; damageNotes:string} |
  {type:'DELIVERY'; recipientName:string; notes:string; location:DeliveryLocation|null};

export async function saveReviewProof(bookingId:string, report:Report, photos:File[], signature:File) {
  const files = [...photos,signature];
  if (files.some(f => f.size > reviewProofMaxBytes) || files.reduce((n,f) => n + f.size,0) > 3_800_000) {
    return NextResponse.json({error:'Choose smaller images for the test handover.'},{status:400});
  }
  // The normal form has already validated the MIME types, file signatures and report fields.
  const images = await Promise.all(files.map(async (file,index) => ({
    id:newReviewId('proof'), bookingId, uploaderId:reviewTransporterId, type:report.type,
    imageUrl:`data:${file.type};base64,${Buffer.from(await file.arrayBuffer()).toString('base64')}`,
    note:report.type === 'COLLECTION'
      ? (index === photos.length ? '__POC_SIGNATURE__' : 'Proof of collection photo')
      : (index === photos.length ? '__POD_SIGNATURE__' : 'Proof of delivery photo'),
  })));
  try {
    const submittedAt = await prisma.$transaction(async tx => {
      const where = {id:bookingId,customerId:reviewCustomerId,transporterId:reviewTransporterId};
      const job = await tx.booking.findFirstOrThrow({where,select:{jobId:true}});
      if (!isReviewId(job.jobId,'job')) throw Error('Review booking required.');
      await lockJob(tx,job.jobId);
      const booking = await tx.booking.findFirstOrThrow({where,include:{payment:true}});
      if (!reviewDeliveryPair(booking)) throw Error('Review booking required.');
      const [dates] = await tx.$queryRaw<{pocSubmittedAt:Date|null;podSubmittedAt:Date|null}[]>`SELECT "pocSubmittedAt", "podSubmittedAt" FROM "Booking" WHERE "id"=${bookingId}`;
      const prior = report.type === 'COLLECTION' ? dates.pocSubmittedAt : dates.podSubmittedAt;
      if (prior) return prior;
      const accepted = report.type === 'COLLECTION' ? ['CONFIRMED','COLLECTION_SCHEDULED'] : ['IN_TRANSIT','ARRIVING_SOON'];
      if (!accepted.includes(booking.status) || booking.payment?.status !== 'PAID' ||
        booking.payment.paidPence < booking.payment.transportValuePence) throw Error('The booking is not ready for this handover.');
      const submittedAt = new Date();
      for (const image of images) await tx.evidence.create({data:image,select:{id:true}});
      if (report.type === 'COLLECTION') {
        await tx.$executeRaw(reviewCollectionUpdate(bookingId,report.releasedBy,report.condition,report.damageNotes,submittedAt));
        await tx.trackingEvent.create({data:{bookingId,actorId:reviewTransporterId,status:'IN_TRANSIT',
          note:report.condition === 'EXISTING_DAMAGE' ? `Vehicle collected. Existing damage recorded: ${report.damageNotes}` : 'Vehicle collected. No existing damage reported.'}});
      } else {
        await tx.$executeRaw(reviewDeliveryUpdate(bookingId,report.recipientName,report.notes,submittedAt,report.location));
        await tx.transportJob.update({where:{id:booking.jobId},data:{status:'COMPLETED'}});
        await tx.trackingEvent.create({data:{bookingId,actorId:reviewTransporterId,status:'DELIVERED',
          note:report.notes || `Proof of delivery signed by ${report.recipientName}`}});
      }
      return submittedAt;
    },{timeout:15000});
    return NextResponse.json({ok:true,submittedAt});
  } catch {
    return NextResponse.json({error:'Unable to submit this test handover. Check the booking status and try again.'},{status:409});
  }
}

export async function readReviewProof(request:Request, user:{id:string;role:string}, id:string) {
  if (!isReviewId(id,'proof') || !reviewRequestAllowed(request.headers) || !reviewActorAllowed(user)) {
    return NextResponse.json({error:'Access denied'},{status:403});
  }
  const row = await prisma.evidence.findFirst({where:{id,uploaderId:reviewTransporterId,booking:{
    customerId:reviewCustomerId,transporterId:reviewTransporterId}},select:{imageUrl:true,bookingId:true}});
  const prefix = row?.imageUrl.match(proofMimePrefix);
  if (!row || !isReviewId(row.bookingId,'booking') || !prefix) return NextResponse.json({error:'Photo not found'},{status:404});
  return new Response(Buffer.from(row.imageUrl.slice(prefix[0].length),'base64'),{headers:{
    'Content-Type':prefix[1], 'Cache-Control':'private, no-store', 'Content-Disposition':'inline', 'X-Content-Type-Options':'nosniff',
  }});
}
