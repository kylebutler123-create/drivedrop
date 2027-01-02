import {randomUUID} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {Prisma, type Role} from '@prisma/client';
import {prisma} from './prisma';
import {outstandingPayoutFines} from './outstanding-payout-fines';
import {archivedStripeParticipantId} from './archived-participant';
import {enqueueAccountErasureStorage} from './account-erasure-storage';

import {openQuoteRequestsWhere} from './job-expiry';
type Tx = Prisma.TransactionClient;

async function blockers(db: Tx, userId: string) {
  const participant = {OR: [{customerId: userId}, {transporterId: userId}]};
  const [liveJobs, activeBookings, bookingDisputes, reviewDisputes, pendingAvailability, unsettledPayments,
    outstandingFees, pendingConnect] = await Promise.all([
    db.transportJob.count({where: {customerId: userId, OR: [
      openQuoteRequestsWhere(), {status: 'BOOKED', booking: null},
    ]}}),
    db.booking.count({where: {AND: [participant, {OR: [
      {status: {notIn: ['DELIVERED', 'CANCELLED']}},
      {status: 'DELIVERED', customerConfirmedAt: null, payment: {
        status: {in: ['PAID', 'PARTIALLY_REFUNDED']}, payoutStatus: 'NOT_READY',
      }},
    ]}]}}),
    db.dispute.count({where: {status: {in: ['OPEN', 'UNDER_REVIEW']},
      OR: [{raisedById: userId}, {booking: participant}]}}),
    db.review.count({where: {...participant, moderationStatus: 'UNDER_REVIEW'}}),
    db.availabilityRequest.count({where: {AND: [participant, {OR: [
      {activeJobId: {not: null}}, {status: {in: ['AWAITING_AUTHORISATION', 'AWAITING_TRANSPORTER', 'AWAITING_PAYMENT', 'CAPTURING']}},
      {paymentState: {in: ['AUTHORISED', 'CAPTURE_PENDING', 'RELEASE_PENDING']}},
    ]}]}}),
    db.bookingPayment.count({where: {booking: participant, OR: [
      {booking: {transporterId: userId}, payoutStatus: {in: ['READY', 'HELD', 'PROCESSING', 'FAILED']}},
      {booking: {transporterId: userId}, payoutStatus: 'NOT_READY', status: {in: ['PAID', 'PARTIALLY_REFUNDED']}},
      {status: 'AUTHORIZED'}, {stripeRefunds: {some: {activePaymentId: {not: null}}}},
    ]}}),
    outstandingPayoutFines([userId], db),
    db.stripeConnectAccount.count({where: {userId, OR: [
      {stripeAccountId: null, creationStartedAt: {not: null}},
      {lastBankPayoutStatus: {in: ['pending', 'in_transit']}},
    ]}}),
  ]);
  return {liveJobs, activeBookings, openDisputes: bookingDisputes + reviewDisputes, pendingAvailability,
    unsettledTransporterPayments: unsettledPayments + outstandingFees.length + pendingConnect};
}

export function getAccountDeletionBlockers(userId: string) {
  return blockers(prisma, userId);
}

async function erasePersonalContent(tx: Tx, userId: string, name: string) {
  // Clear an entire pending digest containing this recipient using the same skip
  // semantics as the sender. Changing one recipient under its idempotency key
  // could otherwise duplicate mail after a timeout.
  await tx.$executeRaw`
    UPDATE "JobDigestRun" SET "cursor" = "pending"->>'cursor',
      "skippedCount" = "skippedCount" + jsonb_array_length("pending"->'recipients'), "pending" = NULL
    WHERE "pending" @> jsonb_build_object('recipients', jsonb_build_array(jsonb_build_object('id', ${userId}::text)))`;

  const support = await tx.supportConversation.findUnique({where: {userId}, select: {id: true}});
  if (support) {
    const href = '/messages?bookingId=' + encodeURIComponent('support:' + support.id);
    await tx.$executeRaw`DELETE FROM "Notification" WHERE "href"=${href} AND "type"='MESSAGE'`;
  }
  // A booking notification contains a copy of the sender name, without a
  // senderId. Match its exact message template, recipient and vehicle.
  await tx.$executeRaw`
    UPDATE "Notification" AS n SET "body" = 'A previous participant sent a booking message.'
    FROM "Booking" AS b JOIN "TransportJob" AS j ON j."id" = b."jobId"
    WHERE n."type"='MESSAGE' AND n."title"='New booking message' AND n."href"='/messages'
      AND ((b."customerId"=${userId} AND n."userId"=b."transporterId")
        OR (b."transporterId"=${userId} AND n."userId"=b."customerId"))
      AND n."body" IN (
        ${name}::text || ' sent you a message about the ' || trim(j."vehicleMake" || ' ' || j."vehicleModel") || '.',
        ${name}::text || ' sent you a message with a picture about the ' || trim(j."vehicleMake" || ' ' || j."vehicleModel") || '.'
      )`;

  await tx.message.deleteMany({where: {senderId: userId}});
  await tx.supportMessage.deleteMany({where: {senderId: userId}});
  await tx.supportConversation.deleteMany({where: {userId}});
  await tx.verificationDocument.deleteMany({where: {uploaderId: userId}});
  await tx.transporterVerification.deleteMany({where: {transporterId: userId}});
  await tx.review.deleteMany({where: {customerId: userId}});
  await tx.review.updateMany({where: {transporterId: userId}, data: {
    transporterResponse: null, transporterRespondedAt: null, disputeReason: null, disputeDetails: null,
  }});

  // Remove abandoned quotes and requests without a payment or counterparty
  // record to preserve. A retained quote keeps only its commercial terms.
  await tx.availabilityRequest.deleteMany({where: {OR: [{customerId: userId}, {transporterId: userId}],
    bookingId: null, checkoutSessionId: null, paymentIntentId: null}});
  const pendingJobs = await tx.quote.findMany({where: {transporterId: userId, status: 'PENDING', job: {status: 'QUOTED'}},
    distinct: ['jobId'], select: {jobId: true}});
  await tx.quote.deleteMany({where: {transporterId: userId, booking: null, availabilityRequests: {none: {}}}});
  await tx.quote.updateMany({where: {transporterId: userId, status: 'PENDING'}, data: {status: 'WITHDRAWN'}});
  if (pendingJobs.length) {
    await tx.transportJob.updateMany({where: {id: {in: pendingJobs.map(job => job.jobId)}, status: 'QUOTED',
      quotes: {none: {status: 'PENDING'}}}, data: {status: 'OPEN'}});
  }
  await tx.quote.updateMany({where: {transporterId: userId}, data: {message: null}});
  await tx.transportJob.deleteMany({where: {customerId: userId, booking: null, quotes: {none: {}}, availabilityRequests: {none: {}}}});
  await tx.transportJob.updateMany({where: {customerId: userId}, data: {
    registration: null, vehiclePhotoPath: null, marketDetails: Prisma.DbNull, marketHidden:true, collection: 'Address removed', delivery: 'Address removed',
  }});
  await tx.stripeConnectAccount.deleteMany({where: {userId, stripeAccountId: null, creationStartedAt: null, payouts: {none: {}}}});
}

// Existing financial/booking records must keep valid relationships for receipts,
// counterparty history and later payment reconciliation. The original login
// record is physically removed even when an archived participant is needed.
async function archiveHistory(tx: Tx, userId: string, role: Role) {
  const linkedStripe = await tx.stripeConnectAccount.count({where: {userId}});
  const archiveId = linkedStripe ? archivedStripeParticipantId(userId) : randomUUID();
  const archiveEmail = 'deleted-' + randomUUID() + '@example.invalid';
  await tx.user.create({data: {id: archiveId, role, email: archiveEmail, name: 'Deleted account',
    passwordHash: '!', accountStatus: 'DELETED', workRestricted: true, dailyJobEmails: false}});

  const retained = await Promise.all([
    tx.transportJob.updateMany({where: {customerId: userId}, data: {customerId: archiveId}}),
    tx.quote.updateMany({where: {transporterId: userId}, data: {transporterId: archiveId}}),
    tx.booking.updateMany({where: {customerId: userId}, data: {customerId: archiveId}}),
    tx.booking.updateMany({where: {transporterId: userId}, data: {transporterId: archiveId}}),
    tx.availabilityRequest.updateMany({where: {customerId: userId}, data: {customerId: archiveId}}),
    tx.availabilityRequest.updateMany({where: {transporterId: userId}, data: {transporterId: archiveId}}),
    tx.review.updateMany({where: {transporterId: userId}, data: {transporterId: archiveId}}),
    tx.trackingEvent.updateMany({where: {actorId: userId}, data: {actorId: archiveId, note: null}}),
    tx.evidence.updateMany({where: {uploaderId: userId}, data: {uploaderId: archiveId}}),
    tx.dispute.updateMany({where: {raisedById: userId}, data: {raisedById: archiveId}}),
    tx.transporterCancellationFee.updateMany({where: {transporterId: userId}, data: {transporterId: archiveId}}),
    tx.financeEvent.updateMany({where: {actorId: userId}, data: {actorId: archiveId}}),
    tx.stripeConnectAccount.updateMany({where: {userId}, data: {
      userId: archiveId, creationEmail: archiveEmail, creationName: 'Deleted account',
    }}),
  ]);
  if (retained.every(result => result.count === 0)) await tx.user.delete({where: {id: archiveId}});
}

// Reservations lock TransportJob, disputes lock Booking and financial workers
// lock BookingPayment. Wait for those writers before taking the eligibility
// snapshot. The User lock also stops new FK-backed work for this account.
async function lockAccountWork(tx: Tx, userId: string) {
  await tx.$queryRaw`SELECT j.id FROM "TransportJob" j
    WHERE j.status IN ('OPEN', 'QUOTED', 'BOOKED') AND (j."customerId"=${userId} OR EXISTS (
      SELECT 1 FROM "Quote" q WHERE q."jobId"=j.id AND q."transporterId"=${userId}))
    ORDER BY j.id FOR UPDATE OF j`;
  await tx.$queryRaw`SELECT id FROM "Booking" WHERE "customerId"=${userId} OR "transporterId"=${userId}
    ORDER BY id FOR UPDATE`;
  await tx.$queryRaw`SELECT p.id FROM "BookingPayment" p JOIN "Booking" b ON b.id=p."bookingId"
    WHERE b."customerId"=${userId} OR b."transporterId"=${userId} ORDER BY p.id FOR UPDATE OF p`;
  await tx.$queryRaw`SELECT id FROM "StripeConnectAccount" WHERE "userId"=${userId} ORDER BY id FOR UPDATE`;
  await tx.$queryRaw`SELECT id FROM "Review" WHERE "customerId"=${userId} OR "transporterId"=${userId}
    ORDER BY id FOR UPDATE`;
}

export async function deleteAccount(userId: string, password: string) {
  const credentials = await prisma.user.findUnique({where: {id: userId}, select: {passwordHash: true, accountStatus: true, role: true}});
  if (!credentials || credentials.accountStatus !== 'ACTIVE' || credentials.role === 'ADMIN') return {status: 'unavailable'} as const;
  if (!await bcrypt.compare(password, credentials.passwordHash)) return {status: 'wrong-password'} as const;

  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(async tx => {
        await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id"=${userId} FOR UPDATE`;
        const user = await tx.user.findUnique({where: {id: userId}, select: {email: true, name: true, passwordHash: true, accountStatus: true, role: true}});
        if (!user || user.accountStatus !== 'ACTIVE' || user.role === 'ADMIN') return {status: 'unavailable'} as const;
        if (user.passwordHash !== credentials.passwordHash) return {status: 'wrong-password'} as const;
        await lockAccountWork(tx, userId);
        const state = await blockers(tx, userId);
        if (Object.values(state).some(value => value > 0)) return {status: 'blocked', blockers: state} as const;

        const receiptToken = await enqueueAccountErasureStorage(tx, userId);
        await tx.marketCode.deleteMany({where:{OR:[{email:user.email},{data:{path:['account'],equals:userId}}]}});
        await tx.marketInbox.deleteMany({where:{owner:userId}});
        await tx.marketMedia.deleteMany({where:{author:userId}});
        await tx.marketMessage.deleteMany({where:{sender:userId}});
        await tx.marketTicket.deleteMany({where:{author:userId,kind:{in:['support','support-deleted']}}});
        await erasePersonalContent(tx, userId, user.name);
        await archiveHistory(tx, userId, user.role);
        // DB cascades remove this identity's sessions, password/email-change
        // tokens, payout details, inbox state and personal notifications.
        await tx.user.delete({where: {id: userId}});
        return {status: 'deleted', email: user.email, receiptToken} as const;
      }, {isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 30000});
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || attempt >= 3) throw error;
      const concurrent = error.code === 'P2034' || (error.code === 'P2010' && ['40001', '40P01'].includes(String(error.meta?.code)));
      if (!concurrent) throw error;
    }
  }
}
