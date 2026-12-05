import {calculateCustomerPrice} from './finance';
import {isReviewId, reviewCustomerId, reviewTransporterId} from './mobile-qa-review';

function fields(value:unknown, names:string[]) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value,key));
}
const date = (value:unknown) => value instanceof Date && Number.isFinite(+value);
const time = (value:unknown) => value === null || typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const quotePrice = (pence:number) => Number.isInteger(pence) && pence >= 1000 && pence <= 10_000_000;

function reviewRequestCreate(data:any) {
  return fields(data,['id','jobId','quoteId','activeJobId','customerId','transporterId','pricePence','authorisedAmountPence',
    'status','paymentState','paymentProvider','paymentEnvironment','paymentIntentId','authorisationExpiresAt',
    'respondBy','collectionDate','collectionFrom','collectionUntil']) &&
    isReviewId(data.id,'request') && isReviewId(data.jobId,'job') && isReviewId(data.quoteId,'quote') &&
    data.activeJobId === data.jobId && data.customerId === reviewCustomerId && data.transporterId === reviewTransporterId &&
    quotePrice(data.pricePence) && data.authorisedAmountPence === calculateCustomerPrice(data.pricePence).customerTotalPence &&
    data.status === 'AWAITING_TRANSPORTER' && data.paymentState === 'AUTHORISED' && data.paymentProvider === 'TEST' &&
    data.paymentEnvironment === 'preview' && data.paymentIntentId === 'test_auth_' + data.id &&
    date(data.respondBy) && date(data.authorisationExpiresAt) && data.respondBy < data.authorisationExpiresAt &&
    date(data.collectionDate) && time(data.collectionFrom) && time(data.collectionUntil);
}

function reviewRequestUpdate(data:any) {
  if (fields(data,['status','confirmedAt','paymentState'])) {
    return data.status === 'CAPTURING' && date(data.confirmedAt) && data.paymentState === 'CAPTURE_PENDING';
  }
  if (fields(data,['status','paymentState','bookingId','activeJobId'])) {
    return data.status === 'BOOKED' && data.paymentState === 'CAPTURED' && isReviewId(data.bookingId,'booking') && data.activeJobId === null;
  }
  return fields(data,['status','activeJobId','paymentState']) && ['EXPIRED','DECLINED','WITHDRAWN'].includes(data.status) &&
    data.activeJobId === null && data.paymentState === 'RELEASED';
}

function reviewBookingCreate(data:any) {
  if (!fields(data,['id','jobId','quoteId','customerId','transporterId','agreedPricePence','status','payment']) ||
    !isReviewId(data.id,'booking') || !isReviewId(data.jobId,'job') || !isReviewId(data.quoteId,'quote') ||
    data.customerId !== reviewCustomerId || data.transporterId !== reviewTransporterId ||
    !quotePrice(data.agreedPricePence) || data.status !== 'CONFIRMED' || !fields(data.payment,['create'])) return false;
  const payment = data.payment.create;
  const total = calculateCustomerPrice(data.agreedPricePence).customerTotalPence;
  return fields(payment,['id','transportValuePence','depositPence','platformFeePence','transporterProceedsPence',
    'remainingBalancePence','status','paidPence','provider','providerReference']) &&
    isReviewId(payment.id,'payment') && payment.transportValuePence === total && payment.depositPence === total &&
    payment.paidPence === total && payment.transporterProceedsPence === data.agreedPricePence &&
    payment.platformFeePence === total - data.agreedPricePence && payment.remainingBalancePence === 0 &&
    payment.status === 'PAID' && payment.provider === 'TEST' && typeof payment.providerReference === 'string' &&
    payment.providerReference.startsWith('test_auth_') && isReviewId(payment.providerReference.slice('test_auth_'.length),'request');
}

export function reviewPaymentQueryAllowed(model:string | undefined, operation:string, args:any) {
  if (!model) return operation === '$queryRaw' && args?.strings?.length === 2 &&
    args.strings[0] === 'SELECT "id" FROM "TransportJob" WHERE "id"=' && args.strings[1] === ' FOR UPDATE' &&
    Array.isArray(args.values) && args.values.length === 1 && isReviewId(args.values[0],'job');

  const where = args?.where, data = args?.data;
  if (model === 'AvailabilityRequest') {
    if (operation === 'create') return fields(args,['data']) && reviewRequestCreate(data);
    return operation === 'update' && fields(args,['where','data']) && fields(where,['id']) &&
      isReviewId(where.id,'request') && reviewRequestUpdate(data);
  }
  if (model === 'Booking' && operation === 'create') {
    return fields(args,['data','include']) && fields(args.include,['payment']) && args.include.payment === true && reviewBookingCreate(data);
  }
  if (model === 'FinanceEvent' && operation === 'create') {
    return fields(args,['data']) && fields(data,['paymentId','type','amountPence','actorId','note']) &&
      isReviewId(data.paymentId,'payment') && data.type === 'PAYMENT_CAPTURED' && Number.isInteger(data.amountPence) &&
      data.amountPence >= 1000 && data.amountPence <= calculateCustomerPrice(10_000_000).customerTotalPence &&
      data.actorId === reviewTransporterId && data.note === 'Authorised payment captured on transporter confirmation';
  }
  if (!fields(args,['where','data'])) return false;
  if (model === 'TransportJob' && operation === 'update') {
    return fields(where,['id']) && isReviewId(where.id,'job') &&
      fields(data,['status','collectionDate','collectionFrom','collectionUntil']) && data.status === 'BOOKED' &&
      date(data.collectionDate) && time(data.collectionFrom) && time(data.collectionUntil);
  }
  if (model === 'TransportJob' && operation === 'updateMany') {
    return fields(where,['id','status']) && isReviewId(where.id,'job') && where.status === 'QUOTED' &&
      fields(data,['status']) && data.status === 'OPEN';
  }
  if (model !== 'Quote' || !fields(data,['status'])) return false;
  if (operation === 'update') return fields(where,['id']) && isReviewId(where.id,'quote') && data.status === 'ACCEPTED';
  if (operation !== 'updateMany' || !isReviewId(where?.jobId,'job') || where.status !== 'PENDING') return false;
  if (data.status === 'WITHDRAWN') return fields(where,['id','jobId','transporterId','status']) && isReviewId(where.id,'quote') && where.transporterId === reviewTransporterId;
  return data.status === 'DECLINED' && fields(where,['id','jobId','status']) && fields(where.id,['not']) && isReviewId(where.id.not,'quote');
}
