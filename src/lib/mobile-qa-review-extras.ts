import {isReviewId, reviewCustomerId, reviewTransporterId} from './mobile-qa-review';

function exactKeys(value: unknown, keys: string[]) {
  return !!value && typeof value === 'object' && Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key));
}

export function mobileQaReviewExtrasWriteAllowed(model: string | undefined, operation: string, args: any) {
  const data = args?.data;
  if (model === 'Review' && operation === 'create') {
    const fields = ['bookingId', 'customerId', 'transporterId', 'rating', 'verified'];
    return exactKeys(args, ['data']) && (exactKeys(data, fields) || exactKeys(data, [...fields, 'body'])) &&
      isReviewId(data.bookingId, 'booking') && data.customerId === reviewCustomerId && data.transporterId === reviewTransporterId &&
      Number.isInteger(data.rating) && data.rating >= 1 && data.rating <= 5 && data.verified === true &&
      (data.body === undefined || typeof data.body === 'string' && data.body.length <= 2000);
  }
  if (model !== 'Quote' || operation !== 'update' || !exactKeys(args, ['where', 'data'])) return false;
  const where = args.where;
  if (!exactKeys(where, ['id', 'jobId', 'transporterId']) || !isReviewId(where.id, 'quote') ||
      !isReviewId(where.jobId, 'job') || where.transporterId !== reviewTransporterId) return false;
  if (exactKeys(data, ['dateNegotiationStatus'])) return data.dateNegotiationStatus === 'ACCEPTED';
  if (!exactKeys(data, ['dateNegotiationStatus', 'proposedCollectionDate', 'proposedCollectionFrom', 'proposedCollectionUntil'])) return false;
  if (data.dateNegotiationStatus === 'DECLINED') {
    return data.proposedCollectionDate === null && data.proposedCollectionFrom === null && data.proposedCollectionUntil === null;
  }
  const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
  return ['COUNTERED', 'PROPOSED'].includes(data.dateNegotiationStatus) && data.proposedCollectionDate instanceof Date &&
    Number.isFinite(data.proposedCollectionDate.getTime()) && time.test(data.proposedCollectionFrom) && time.test(data.proposedCollectionUntil);
}
