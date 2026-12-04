import {createHash} from 'node:crypto';
import {mobileQaConfigurationValid, mobileQaEnabled, mobileQaFixtureIds, mobileQaHostAllowed, MOBILE_QA_ORIGIN} from './mobile-qa-policy';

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

export function mobileQaQueryAllowed(model: string | undefined, operation: string, args: any) {
  if (model && readOperations.has(operation)) return true;
  if (model === 'Evidence' && operation === 'upsert') return qaEvidenceUpsertAllowed(args);
  if (model === 'Session') {
    if (operation === 'create') return mobileQaFixtureIds.has(args?.data?.userId) &&
      /^[a-f0-9]{64}$/.test(args?.data?.tokenHash || '') && args?.data?.expiresAt instanceof Date &&
      Object.keys(args.data).every(key => ['userId', 'tokenHash', 'expiresAt'].includes(key));
    if (operation === 'deleteMany') return mobileQaFixtureIds.has(args?.where?.userId) ||
      (typeof args?.where?.tokenHash === 'string' && /^[a-f0-9]{64}$/.test(args.where.tokenHash));
  }
  if (model === 'User' && operation === 'update') return mobileQaFixtureIds.has(args?.where?.id) &&
    Object.keys(args?.data || {}).length === 1 && /^\$2[aby]\$\d\d\$[./A-Za-z0-9]{53}$/.test(args?.data?.passwordHash || '');
  if (!model && ['$queryRaw', '$queryRawUnsafe'].includes(operation)) {
    const sql = rawSql(args).replace(/\s+/g, ' ').trim();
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
