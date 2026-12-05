import type {AvailabilityRequest, Prisma} from '@prisma/client';
import {AvailabilityError} from './availability-error';
import {closeExpired, createCapturedBooking, eligibleQuote, lockJob, quoteCollectionWindow, withdrawAvailabilityQuote, type BookingActor} from './availability';
import {confirmationDeadline, validateCollectionWindow} from './availability-time';
import {calculateCustomerPrice} from './finance';
import {mobileQaEnabled} from './mobile-qa-policy';
import {isReviewId, newReviewId, reviewActorAllowed, reviewCustomerId, reviewTransporterId} from './mobile-qa-review';
import {prisma} from './prisma';

type Role = 'CUSTOMER' | 'TRANSPORTER';
type ResponseAction = 'CONFIRM' | 'DECLINE' | 'WITHDRAW';
type CollectionWindow = {collectionFrom?:string; collectionUntil?:string};

function requireReviewer(actor:BookingActor, role:Role) {
  if (!mobileQaEnabled() || !reviewActorAllowed(actor, role) || actor.accountStatus !== 'ACTIVE' || (role === 'TRANSPORTER' && actor.workRestricted)) throw new Error('Forbidden');
}

async function reviewQuoteJob(db:Prisma.TransactionClient, quoteId:string) {
  if (!isReviewId(quoteId, 'quote')) throw new Error('Not found');
  const quote = await db.quote.findFirst({where:{
    id:quoteId, transporterId:reviewTransporterId, job:{customerId:reviewCustomerId},
  }, select:{jobId:true}});
  if (!quote || !isReviewId(quote.jobId, 'job')) throw new Error('Not found');
  return quote.jobId;
}

export async function reviewPaymentProvider(actor:BookingActor, quoteId:string) {
  requireReviewer(actor, 'CUSTOMER');
  await reviewQuoteJob(prisma, quoteId);
  return {provider:'TEST', testMode:true};
}

function assertReviewRequest(row:AvailabilityRequest | null): asserts row is AvailabilityRequest {
  if (!row || !isReviewId(row.id, 'request') || !isReviewId(row.quoteId, 'quote') || !isReviewId(row.jobId, 'job') ||
    row.customerId !== reviewCustomerId || row.transporterId !== reviewTransporterId ||
    row.paymentProvider !== 'TEST' || row.paymentEnvironment !== 'preview' ||
    row.checkoutSessionId !== null || row.paymentIntentId !== 'test_auth_' + row.id ||
    row.authorisedAmountPence !== calculateCustomerPrice(row.pricePence).customerTotalPence) throw new Error('Not found');
}

export async function reviewPaymentRequest(actor:BookingActor, id:string) {
  requireReviewer(actor, 'CUSTOMER');
  if (!isReviewId(id, 'request')) throw new Error('Not found');
  const row = await prisma.availabilityRequest.findUnique({where:{id}});
  assertReviewRequest(row);
  return row;
}

export async function authoriseReviewQuote(actor:BookingActor, quoteId:string, window:CollectionWindow) {
  requireReviewer(actor, 'CUSTOMER');
  const result = await prisma.$transaction(async tx => {
    const jobId = await reviewQuoteJob(tx, quoteId);
    await lockJob(tx, jobId);
    const now = new Date();
    const expired = await closeExpired(tx, jobId, now);
    if (expired.withdrawnQuoteIds.includes(quoteId)) return null;

    const current = await tx.availabilityRequest.findFirst({where:{activeJobId:jobId}});
    if (current) {
      assertReviewRequest(current);
      if (current.quoteId !== quoteId) throw new AvailabilityError('Withdraw the current confirmation request before selecting another quote.');
      return {request:current, created:false};
    }
    if (await tx.booking.findUnique({where:{jobId}, select:{id:true}})) throw new AvailabilityError('This quote request already has a booking.');
    const quote = await eligibleQuote(tx, quoteId, now);
    const {date, from, until} = quoteCollectionWindow(quote, window, now);

    const id = newReviewId('request');
    const request = await tx.availabilityRequest.create({data:{
      id, jobId, quoteId, activeJobId:jobId, customerId:reviewCustomerId, transporterId:reviewTransporterId,
      pricePence:quote.pricePence, authorisedAmountPence:calculateCustomerPrice(quote.pricePence).customerTotalPence,
      status:'AWAITING_TRANSPORTER', paymentState:'AUTHORISED', paymentProvider:'TEST',
      paymentEnvironment:'preview', paymentIntentId:'test_auth_' + id, authorisationExpiresAt:new Date(+now + 7*86400_000),
      respondBy:confirmationDeadline(date, until, now, quote.expiresAt), collectionDate:date, collectionFrom:from, collectionUntil:until,
    }});
    return {request, created:true};
  });
  if (!result) throw new AvailabilityError('The confirmation deadline has passed. Please select a fresh quote.');
  return result;
}

export async function respondToReviewPayment(actor:BookingActor, id:string, action:ResponseAction) {
  requireReviewer(actor, action === 'WITHDRAW' ? 'CUSTOMER' : 'TRANSPORTER');
  if (!isReviewId(id, 'request')) throw new Error('Not found');
  return prisma.$transaction(async tx => {
    const initial = await tx.availabilityRequest.findUnique({where:{id}});
    assertReviewRequest(initial);
    await lockJob(tx, initial.jobId);
    const now = new Date();
    await closeExpired(tx, initial.jobId, now);
    const row = await tx.availabilityRequest.findUnique({where:{id}});
    assertReviewRequest(row);
    if (row.status === 'BOOKED') {
      if (action !== 'CONFIRM') throw new AvailabilityError('This booking is already active.');
      return row;
    }
    if (['DECLINED','WITHDRAWN','EXPIRED'].includes(row.status)) return row;
    if (row.status !== 'AWAITING_TRANSPORTER' || row.paymentState !== 'AUTHORISED' || row.activeJobId !== row.jobId) {
      throw new AvailabilityError('This confirmation request is unavailable.');
    }
    if (action !== 'CONFIRM') {
      if (action === 'DECLINE') await withdrawAvailabilityQuote(tx, row);
      return tx.availabilityRequest.update({where:{id},data:{
        status:action === 'DECLINE' ? 'DECLINED' : 'WITHDRAWN', activeJobId:null, paymentState:'RELEASED',
      }});
    }

    const quote = await eligibleQuote(tx, row.quoteId, now);
    if (quote.jobId !== row.jobId || quote.job.customerId !== reviewCustomerId || quote.transporterId !== reviewTransporterId ||
      quote.pricePence !== row.pricePence) throw new AvailabilityError('This quote has changed. Select it again.');
    validateCollectionWindow(row.collectionDate,row.collectionFrom,row.collectionUntil,now);
    if (!row.authorisationExpiresAt || row.authorisationExpiresAt <= now) throw new AvailabilityError('The test payment authorisation has expired.');
    const capturing = await tx.availabilityRequest.update({where:{id},data:{status:'CAPTURING', confirmedAt:now, paymentState:'CAPTURE_PENDING'}});
    const captured = await createCapturedBooking(tx, capturing, 'test_auth_' + id, actor.id, {
      bookingId:newReviewId('booking'), paymentId:newReviewId('payment'),
    });
    return captured.request;
  });
}
