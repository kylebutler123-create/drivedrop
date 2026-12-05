import {isReviewId, reviewCustomerId, reviewTransporterId, reviewVehiclePhotoPathValid} from './mobile-qa-review';
import {vehicleTypes} from './vehicle-types';
import {transportTypeValues} from './transport-types';

function keys(value: any, required: string[], optional: string[] = []) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    required.every(key => Object.hasOwn(value, key)) &&
    Object.keys(value).every(key => required.includes(key) || optional.includes(key));
}
const date = (v: unknown) => v instanceof Date && Number.isFinite(+v);
const time = (v: unknown) => typeof v === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(v);
const text = (v: unknown, min: number, max: number) => typeof v === 'string' && v.length >= min && v.length <= max;
const cash = (v: number) => Number.isInteger(v) && v >= 1000 && v <= 10_000_000;

function jobCreation(data: any) {
  return keys(data, ['id','customerId','collection','delivery','vehicleMake','vehicleModel','running','transportType',
    'vehiclePhotoPath','collectionDate','collectionFrom','collectionUntil'], ['registration']) &&
    isReviewId(data.id, 'job') && data.customerId === reviewCustomerId && text(data.collection, 2, 1000) &&
    text(data.delivery, 2, 1000) && text(data.vehicleMake, 1, 200) && text(data.vehicleModel, 1, 200) &&
    (data.registration == null || text(data.registration, 0, 100)) && typeof data.running === 'boolean' &&
    transportTypeValues.some(t => t === data.transportType) && date(data.collectionDate) &&
    time(data.collectionFrom) && time(data.collectionUntil) &&
    (data.vehiclePhotoPath === null || reviewVehiclePhotoPathValid(data.vehiclePhotoPath, data.id));
}

const proposalFields = ['proposedCollectionDate','proposedCollectionFrom','proposedCollectionUntil','dateNegotiationStatus'];
function proposalValid(data: any) {
  return (data.proposedCollectionDate === null || date(data.proposedCollectionDate)) &&
    (data.proposedCollectionFrom === null || time(data.proposedCollectionFrom)) &&
    (data.proposedCollectionUntil === null || time(data.proposedCollectionUntil)) &&
    ['ORIGINAL','PROPOSED','COUNTERED','DECLINED'].includes(data.dateNegotiationStatus);
}
function quoteTerms(data: any) {
  return cash(data.pricePence) && (data.expiresAt === null || date(data.expiresAt)) &&
    (data.message == null || text(data.message,0,1000)) && proposalValid(data);
}

export function reviewMarketWriteAllowed(model: string | undefined, operation: string, args: any) {
  const where = args?.where, data = args?.data;
  if (!model && operation === '$executeRaw') {
    return args?.strings?.length === 3 && args.strings[0] === 'UPDATE "TransportJob" SET "vehicleType"=' &&
      args.strings[1] === ' WHERE "id"=' && args.strings[2] === '' && args.values?.length === 2 &&
      vehicleTypes.some(v => v === args.values[0]) && isReviewId(args.values[1], 'job');
  }
  if (!model && operation === '$queryRaw') {
    return args?.strings?.length === 2 && args.strings[0] === 'SELECT "id" FROM "TransportJob" WHERE "id"=' &&
      args.strings[1] === ' FOR UPDATE' && args.values?.length === 1 && isReviewId(args.values[0], 'job');
  }
  if (model === 'TransportJob') {
    if (operation === 'create') return keys(args,['data']) && jobCreation(data);
    if (!keys(where, ['id']) || !isReviewId(where.id, 'job')) return false;
    if (operation === 'delete') return keys(args,['where']);
    if (operation !== 'update') return false;
    if (keys(data, ['vehiclePhotoPath'])) return (data.vehiclePhotoPath === null || reviewVehiclePhotoPathValid(data.vehiclePhotoPath,where.id));
    return keys(data,['status']) && ['OPEN','QUOTED','CANCELLED'].includes(data.status);
  }
  if (model === 'Quote') {
    if (operation === 'create') {
      return keys(data,['id','jobId','transporterId','expiresAt','pricePence',...proposalFields],['message']) &&
        isReviewId(data.id,'quote') && isReviewId(data.jobId,'job') && data.transporterId === reviewTransporterId && quoteTerms(data);
    }
    if (operation === 'updateMany') return keys(where,['jobId','status']) && isReviewId(where.jobId,'job') &&
      where.status === 'PENDING' && keys(data,['status']) && data.status === 'DECLINED';
    if (operation !== 'update' || !keys(where,['id']) || !isReviewId(where.id,'quote')) return false;
    if (keys(data,['status'])) return data.status === 'WITHDRAWN';
    return keys(data,['status','expiresAt','pricePence','message',...proposalFields]) &&
      data.status === 'PENDING' && quoteTerms(data);
  }
  return false;
}
