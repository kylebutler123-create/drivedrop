import {Prisma} from '@prisma/client';
import {reviewImageMaxBytes,reviewImageUriValid} from './mobile-qa-review-messages';
import {isReviewId, reviewCustomerId, reviewTransporterId} from './mobile-qa-review';

const keys = (value: any, ...names: string[]) => value && typeof value === 'object' &&
  Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
const textWithin = (value: unknown, limit: number) => typeof value === 'string' && value.length <= limit;
const optionalText = (value: unknown, limit: number) => value === null || textWithin(value, limit);
const validDate = (value: unknown) => value instanceof Date && Number.isFinite(value.getTime());
const validMoney = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
const inRange = (value: unknown, min: number, max: number) => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

export const reviewProofMaxBytes = reviewImageMaxBytes;
export const proofMimePrefix = /^data:(image\/(?:png|jpeg|webp));base64,/;

function allowedProofWrite(data: any) {
  if (!keys(data, 'id','bookingId','uploaderId','type','imageUrl','note') || !isReviewId(data.id,'proof') ||
    !isReviewId(data.bookingId,'booking') || data.uploaderId !== reviewTransporterId ||
    typeof data.imageUrl !== 'string' || !reviewImageUriValid(data.imageUrl, data.imageUrl.match(proofMimePrefix)?.[1])) return false;
  return data.type === 'COLLECTION' && ['Proof of collection photo','__POC_SIGNATURE__'].includes(data.note) ||
    data.type === 'DELIVERY' && ['Proof of delivery photo','__POD_SIGNATURE__'].includes(data.note);
}

export type DeliveryLocation = {latitude:number; longitude:number; accuracyMeters:number; capturedAt:Date};

const reviewWhere = ` WHERE "id"=? AND "customerId"='qa-customer-a' AND "transporterId"='qa-transporter-a'`;
const collectionSql = 'UPDATE "Booking" SET "pocReleasedByName"=?, "pocCondition"=?, "pocDamageNotes"=?, ' +
  `"pocSubmittedAt"=?, "status"='IN_TRANSIT'::"BookingStatus"` + reviewWhere;
const deliverySql = 'UPDATE "Booking" SET "podRecipientName"=?, "podNotes"=?, "podSubmittedAt"=?, ' +
  '"deliveryLatitude"=?, "deliveryLongitude"=?, "deliveryLocationAccuracyMeters"=?, "deliveryLocationCapturedAt"=?, ' +
  `"status"='DELIVERED'::"BookingStatus"` + reviewWhere;

export function reviewCollectionUpdate(id:string, name:string, condition:string, damage:string, date:Date) {
  return Prisma.sql(collectionSql.split('?'), name, condition, damage || null, date, id);
}

export function reviewDeliveryUpdate(id:string, name:string, notes:string, date:Date, location:DeliveryLocation|null) {
  return Prisma.sql(deliverySql.split('?'), name, notes || null, date, location?.latitude ?? null, location?.longitude ?? null,
    location?.accuracyMeters ?? null, location?.capturedAt ?? null, id);
}

function allowedProofUpdate(sql:string, values:unknown[]) {
  if (sql === collectionSql) {
    const [name,condition,damage,date,id] = values;
    return values.length === 5 && textWithin(name,120) && (condition === 'EXISTING_DAMAGE' || condition === 'NO_DAMAGE') &&
      optionalText(damage,1500) && validDate(date) && isReviewId(id,'booking');
  }
  if (sql !== deliverySql || values.length !== 8) return false;
  const [name,notes,date,lat,lon,accuracy,captured,id] = values;
  const hasLocation = inRange(lat,-90,90) && inRange(lon,-180,180) && inRange(accuracy,0,100000) && validDate(captured);
  const noLocation = lat === null && lon === null && accuracy === null && captured === null;
  return textWithin(name,120) && optionalText(notes,1000) && validDate(date) && (hasLocation || noLocation) && isReviewId(id,'booking');
}

export function qaReviewerDeliveryWriteAllowed(model: string | undefined, operation: string, args: any) {
  const data = args?.data;
  if (!model && Array.isArray(args?.strings) && Array.isArray(args?.values)) {
    const sql = args.strings.join('?').replace(/\s+/g,' ').trim();
    if (operation === '$executeRaw' && allowedProofUpdate(sql,args.values)) return true;
    if (operation === '$queryRaw' && sql === 'SELECT id FROM "Booking" WHERE id=? FOR UPDATE') {
      return args.values.length === 1 && isReviewId(args.values[0],'booking');
    }
    if (operation === '$executeRaw' && sql === 'INSERT INTO "TransporterCancellationFee" ("id","transporterId","cancelledBookingId","amountPence","appliedPence","status","createdAt") VALUES (?,?,?,?,0,\'PENDING\',NOW()) ON CONFLICT ("cancelledBookingId") DO NOTHING') {
      return args.values.length === 4 && /^[0-9a-f-]{36}$/.test(args.values[0]) && args.values[1] === reviewTransporterId &&
        isReviewId(args.values[2],'booking') && args.values[3] === 5000;
    }
    return false;
  }
  if (operation === 'create' && (keys(args,'data') || model === 'Evidence' && keys(args,'data','select') && keys(args.select,'id') && args.select.id === true)) {
    if (model === 'Evidence') return allowedProofWrite(data);
    if (model === 'TrackingEvent') return (keys(data,'bookingId','actorId','status','note') || keys(data,'bookingId','actorId','status')) &&
      isReviewId(data.bookingId,'booking') && data.actorId === reviewTransporterId &&
      ['COLLECTION_SCHEDULED','COLLECTED','IN_TRANSIT','ARRIVING_SOON','DELIVERED','CANCELLED'].includes(data.status) &&
      (data.note === undefined || textWithin(data.note,1600));
    if (model === 'FinanceEvent' && keys(data,'paymentId','type','amountPence','actorId','note')) {
      return isReviewId(data.paymentId,'payment') && validMoney(data.amountPence) && textWithin(data.note,300) &&
        (data.type === 'PAYOUT_READY' && data.actorId === reviewCustomerId ||
          data.type === 'REFUND_CREATED' && data.actorId === reviewTransporterId);
    }
    return false;
  }
  if (!keys(args,'where','data')) return false;
  if (model === 'Quote' && operation === 'updateMany') {
    return keys(args.where,'jobId') && isReviewId(args.where.jobId,'job') && keys(data,'status') && data.status === 'PENDING';
  }
  if (operation !== 'update' || !keys(args.where,'id')) return false;
  if (model === 'Booking') return isReviewId(args.where.id,'booking') && (
    keys(data, 'status') && ['COLLECTION_SCHEDULED','COLLECTED','IN_TRANSIT','ARRIVING_SOON','CANCELLED'].includes(data.status) ||
    keys(data, 'customerConfirmedAt') && validDate(data.customerConfirmedAt));
  if (model === 'TransportJob') return isReviewId(args.where.id,'job') && keys(data,'status') && ['COMPLETED','OPEN'].includes(data.status);
  if (model !== 'BookingPayment' || !isReviewId(args.where.id,'payment')) return false;
  if (keys(data,'payoutStatus')) return ['READY','HELD'].includes(data.payoutStatus);
  return keys(data,'refundedPence','status','payoutStatus','platformFeePence','transporterProceedsPence') &&
    validMoney(data.refundedPence) && data.status === 'REFUNDED' && data.payoutStatus === 'CANCELLED' &&
    data.platformFeePence === 0 && data.transporterProceedsPence === 0;
}
