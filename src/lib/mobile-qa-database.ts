import {mobileQaReviewExtrasWriteAllowed} from './mobile-qa-review-extras';
import {reviewMarketWriteAllowed} from './mobile-qa-review-market';
import {reviewPaymentQueryAllowed} from './mobile-qa-review-payment-policy';
import {reviewMessageWriteAllowed} from './mobile-qa-review-messages';
import {qaReviewerDeliveryWriteAllowed} from './mobile-qa-review-delivery-guard';
import {createHash} from 'node:crypto';
import {mobileQaCheckoutConfigured, mobileQaCheckoutFixture, mobileQaCheckoutRow} from './mobile-qa-checkout';
import {mobileQaConfigurationValid, mobileQaEnabled, reviewEnvironmentConfigured, sharedReviewAccount, mobileQaFixtureIds, mobileQaHostAllowed, MOBILE_QA_ORIGIN} from './mobile-qa-policy';

import {qaEvidenceUpsertAllowed} from './mobile-qa-evidence';

const readOperations = new Set(['findUnique', 'findUniqueOrThrow', 'findFirst', 'findFirstOrThrow', 'findMany', 'count', 'aggregate', 'groupBy']);
// Fingerprint the existing parameterized login-counter statement, not its values.
// Other raw writes, including schema-repair fallbacks, remain forbidden in QA.
const loginCounterSql = '4d76d5824c53f4f1d8efb0bfab82e3fddc6f6a9d1572dca22fda90e322bddc9e';
const readSqlCalls = new Set(['IN', 'NOT', 'AND', 'OR', 'FROM', 'WHERE', 'EXISTS', 'SELECT',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE', 'NULLIF', 'GREATEST', 'LEAST']);

function rawSql(args: unknown): string {
  const first = Array.isArray(args) ? args[0] : args;
  if (typeof first === 'string') return first;
  if (Array.isArray(first) && first.every(part => typeof part === 'string')) return first.join('?');
  if (first && typeof first === 'object' && 'strings' in first && Array.isArray(first.strings)) return first.strings.join('?');
  return '';
}

function reviewNotificationReadAllowed(args: any) {
  const strings = args?.strings, values = args?.values;
  if (!Array.isArray(strings) || !Array.isArray(values) || strings.length !== values.length + 1 ||
      strings.at(-1) !== '' || !sharedReviewAccount(values.at(-1))) return false;
  const update = 'UPDATE "Notification" SET "readAt"=COALESCE("readAt",NOW()) WHERE ';
  if (values.length === 1) return strings[0] === update + '"userId"=';
  return values.length === 2 && strings[0] === update + '"id"=' && strings[1] === ' AND "userId"=' &&
    typeof values[0] === 'string' && values[0].length > 0;
}

function hasFields(value: any, fields: string[]) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}

const validDate = (value: unknown): value is Date => value instanceof Date && Number.isFinite(value.getTime());
const validTime = (value: unknown) => value === null || typeof value === 'string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);

function checkoutRequestWriteAllowed(operation: string, args: any) {
  if (!mobileQaCheckoutConfigured()) return false;
  const data = args?.data;
  if (operation === 'create') {
    if (!hasFields(args, ['data']) || !hasFields(data, ['id', 'jobId', 'quoteId', 'customerId', 'transporterId',
      'activeJobId', 'pricePence', 'authorisedAmountPence', 'status', 'paymentState', 'paymentProvider',
      'paymentEnvironment', 'collectionDate', 'collectionFrom', 'collectionUntil', 'respondBy'])) return false;
    return mobileQaCheckoutRow(data) && data.status === 'AWAITING_AUTHORISATION' && data.paymentState === 'PENDING' &&
      validDate(data.collectionDate) && validDate(data.respondBy) && validTime(data.collectionFrom) && validTime(data.collectionUntil);
  }
  if (operation !== 'update' || !hasFields(args, ['where', 'data']) || !hasFields(args.where, ['id']) ||
      !mobileQaCheckoutFixture(args.where.id, 'request')) return false;
  if (hasFields(data, ['checkoutSessionId'])) {
    return typeof data.checkoutSessionId === 'string' && /^cs_test_[A-Za-z0-9]+$/.test(data.checkoutSessionId);
  }
  return hasFields(data, ['status', 'paymentState', 'paymentIntentId', 'authorisationExpiresAt', 'respondBy']) &&
    data.status === 'AWAITING_TRANSPORTER' && data.paymentState === 'AUTHORISED' &&
    typeof data.paymentIntentId === 'string' && /^pi_[A-Za-z0-9]+$/.test(data.paymentIntentId) &&
    validDate(data.authorisationExpiresAt) && validDate(data.respondBy) && data.respondBy < data.authorisationExpiresAt;
}

export function mobileQaQueryAllowed(model: string | undefined, operation: string, args: any) {
  if (model && readOperations.has(operation)) return true;
  if (reviewEnvironmentConfigured() && (mobileQaReviewExtrasWriteAllowed(model, operation, args) || reviewMarketWriteAllowed(model, operation, args) ||
      reviewPaymentQueryAllowed(model, operation, args) || reviewMessageWriteAllowed(model, operation, args) ||
      qaReviewerDeliveryWriteAllowed(model, operation, args))) return true;
  if (!model && operation === '$executeRaw') return reviewNotificationReadAllowed(args);
  if (model === 'Evidence' && operation === 'upsert') return qaEvidenceUpsertAllowed(args);
  if (model === 'AvailabilityRequest') return checkoutRequestWriteAllowed(operation, args);
  if (model === 'Session') {
    if (operation === 'create') return mobileQaFixtureIds.has(args?.data?.userId) &&
      /^[a-f0-9]{64}$/.test(args?.data?.tokenHash || '') && args?.data?.expiresAt instanceof Date &&
      Object.keys(args.data).every(key => ['userId', 'tokenHash', 'expiresAt'].includes(key));
    if (operation === 'deleteMany') return mobileQaFixtureIds.has(args?.where?.userId) ||
      (typeof args?.where?.tokenHash === 'string' && /^[a-f0-9]{64}$/.test(args.where.tokenHash));
  }
  if (model === 'User' && operation === 'update') return mobileQaFixtureIds.has(args?.where?.id) && !sharedReviewAccount(args.where.id) &&
    Object.keys(args?.data || {}).length === 1 && /^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(args?.data?.passwordHash || '');
  if (!model && ['$queryRaw', '$queryRawUnsafe'].includes(operation)) {
    // Prisma passes a tagged template as Sql with the two literal fragments and the separate bound value.
    if (operation === '$queryRaw' && args?.strings?.length === 2 &&
        args.strings[0] === 'SELECT "id" FROM "TransportJob" WHERE "id"=' && args.strings[1] === ' FOR UPDATE' &&
        Array.isArray(args.values) && args.values.length === 1 && mobileQaCheckoutConfigured() &&
        mobileQaCheckoutFixture(args.values[0], 'job')) return true;
    const sql = rawSql(args).replace(/\s+/g, ' ').trim();
    if (operation === '$queryRaw' && sql === `SELECT "id" FROM "User" WHERE "id" = ? AND "accountStatus" = 'ACTIVE' AND "passwordHash" = ? FOR NO KEY UPDATE` &&
        args?.strings?.length === 3 && Array.isArray(args.values) && args.values.length === 2 &&
        sharedReviewAccount(args.values[0]) && typeof args.values[1] === 'string') return true;
    if (operation === '$queryRaw' && createHash('sha256').update(sql).digest('hex') === loginCounterSql) return true;
    // Restrict server-owned raw reads too: no multi-statements, write CTEs or
    // DDL repair, even when reached by bypassing the request middleware.
    const statement = sql.replace(/;$/, '').replace(/'(?:''|[^'])*'/g, "''");
    const calls = [...statement.matchAll(/\b([a-z_][a-z_0-9.]*)\s*\(/gi)].map(match => match[1].toUpperCase());
    return /^SELECT\b/i.test(statement) && !/[;]/.test(statement) && !/--|\/\*|"\s*\(/.test(statement) &&
      calls.every(call => readSqlCalls.has(call)) &&
      !/\b(?:INSERT|DELETE|UPDATE|CREATE|ALTER|DROP|TRUNCATE|COPY|CALL|DO|GRANT|REVOKE|INTO|nextval|setval|dblink)\b/i.test(statement) &&
      !/\b(?:pg_|lo_)[a-z_]+\s*\(/i.test(statement);
  }
  return false;
}

export function assertMobileQaDatabaseOperation(model: string | undefined, operation: string, args: unknown, requestHeaders: Pick<Headers, 'get'>) {
  if (!mobileQaEnabled() && process.env.NEXT_PUBLIC_APP_URL !== MOBILE_QA_ORIGIN) return;
  if (!mobileQaConfigurationValid() || !mobileQaHostAllowed(requestHeaders)) throw new Error('QA database access requires the approved test host and isolated database.');
  if (!mobileQaQueryAllowed(model, operation, args)) throw new Error('This database change is disabled in the test environment.');
}
