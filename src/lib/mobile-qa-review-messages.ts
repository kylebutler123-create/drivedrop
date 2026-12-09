import {isReviewId, reviewActorAllowed, reviewCustomerId, reviewTransporterId} from './mobile-qa-review';

import {reportReasons} from './message-safety-options';

const seededBookingIds = new Set([
  'qa-booking-active-a', 'qa-booking-awaiting-a', 'qa-booking-unpaid-a', 'qa-booking-cancelled-a',
]);
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const reviewImageMaxBytes = 900_000;

function reviewBookingId(id: unknown) {
  return typeof id === 'string' && (isReviewId(id, 'booking') || seededBookingIds.has(id));
}

export function reviewConversationAllowed(user: {id:string; role:string}, booking: {id:string; customerId:string; transporterId:string}) {
  return reviewActorAllowed(user) && reviewBookingId(booking.id) &&
    booking.customerId === reviewCustomerId && booking.transporterId === reviewTransporterId;
}

function reviewUserId(id: unknown) {
  return id === reviewCustomerId || id === reviewTransporterId;
}

function only(value: any, ...fields: string[]) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}

function validDate(value: unknown) {
  return value instanceof Date && Number.isFinite(value.getTime());
}

// In QA, the URI and its message are committed together to the existing private
// attachment table. The app only receives a protected attachment ID.
export function reviewImageUriValid(uri: unknown, mimeType: unknown): uri is string {
  if (typeof uri !== 'string' || typeof mimeType !== 'string' || !imageTypes.has(mimeType)) return false;
  const prefix = 'data:' + mimeType + ';base64,';
  if (!uri.startsWith(prefix)) return false;
  const length = uri.length - prefix.length;
  if (!length || length > Math.ceil(reviewImageMaxBytes / 3) * 4 || length % 4 !== 0) return false;
  const encoded = uri.slice(prefix.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return false;
  const header = Buffer.from(encoded.slice(0, 16), 'base64');
  if (mimeType === 'image/png') return header.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a','hex'));
  if (mimeType === 'image/jpeg') return header.subarray(0, 3).equals(Buffer.from('ffd8ff','hex'));
  return header.toString('ascii',0,4) === 'RIFF' && header.toString('ascii',8,12) === 'WEBP';
}

export const reviewAttachmentInsert = 'INSERT INTO "MessageAttachment" ("id","messageId","storagePath","mimeType") VALUES (?, ?, ?, ?)';

export function reviewMessageWriteAllowed(model:string|undefined, operation:string, args:any):boolean {
  if (!model && operation === '$queryRaw' && args?.strings?.join('?') === 'SELECT "id" FROM "User" WHERE "id" = ? FOR NO KEY UPDATE') {
    return args.values?.length === 1 && args.values[0] === reviewCustomerId;
  }
  if (model === 'MessageBlock') {
    const pair = operation === 'createMany' ? args?.data : args?.where;
    const validOperation = (operation === 'createMany' && only(args,'data','skipDuplicates') && args.skipDuplicates === true)
      || (operation === 'deleteMany' && only(args,'where'));
    return validOperation && only(pair,'blockerId','blockedId') && reviewUserId(pair.blockerId)
      && reviewUserId(pair.blockedId) && pair.blockerId !== pair.blockedId;
  }
  if (model === 'BookingMessageReport' && operation === 'createMany') {
    const data = args?.data;
    return only(args,'data','skipDuplicates') && args.skipDuplicates === true && only(data,'reporterId','messageId','reason')
      && reviewUserId(data.reporterId) && reportReasons.includes(data.reason)
      && (isReviewId(data.messageId,'message') || ['qa-message-customer-a','qa-message-transporter-a'].includes(data.messageId));
  }
  if (model === 'Message' && operation === 'create') {
    const d = args?.data;
    return !!(only(d, 'id', 'bookingId', 'senderId', 'body') && isReviewId(d.id, 'message') &&
      reviewBookingId(d.bookingId) && reviewUserId(d.senderId) && typeof d.body === 'string' &&
      d.body.trim().length > 0 && d.body.length <= 2000);
  }
  if (model === 'Message' && operation === 'updateMany') {
    const w = args?.where;
    return !!(only(w, 'bookingId', 'senderId', 'readAt') && reviewBookingId(w.bookingId) &&
      reviewUserId(w.senderId) && w.readAt === null && only(args.data, 'readAt') && validDate(args.data.readAt));
  }
  if (model === 'ConversationInboxState' && operation === 'upsert') {
    const key = args?.where?.bookingId_userId;
    return !!(only(args.where, 'bookingId_userId') && only(key, 'bookingId', 'userId') &&
      reviewBookingId(key.bookingId) && reviewUserId(key.userId) &&
      only(args.update, 'hiddenAt') && validDate(args.update.hiddenAt) &&
      only(args.create, 'bookingId', 'userId', 'hiddenAt') && args.create.bookingId === key.bookingId &&
      args.create.userId === key.userId && validDate(args.create.hiddenAt) &&
      args.create.hiddenAt.getTime() === args.update.hiddenAt.getTime());
  }
  if (!model && operation === '$executeRaw' && args?.strings?.join('?') === reviewAttachmentInsert &&
      Array.isArray(args.values) && args.values.length === 4) {
    const [id, messageId, uri, mimeType] = args.values;
    return isReviewId(id, 'attachment') && isReviewId(messageId, 'message') && reviewImageUriValid(uri, mimeType);
  }
  return false;
}
