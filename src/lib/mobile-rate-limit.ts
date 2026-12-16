import {createHash} from 'node:crypto';
import {isIP} from 'node:net';
import {prisma} from '@/lib/prisma';
import {reviewRequestAllowed, sharedReviewAccount} from '@/lib/mobile-qa-policy';
import {reviewCustomerId, reviewTransporterId} from '@/lib/mobile-qa-policy';

type Counter = {count: number; retryAfterSeconds: number};
const sharedReviewLogins = new Map([
  ['customer.a@example.invalid', reviewCustomerId],
  ['transporter.a@example.invalid', reviewTransporterId],
]);

function clientIp(request: Request): string {
  // Vercel supplies this header itself. Do not accept client-supplied proxy
  // headers on an unconfigured production host; share the unknown bucket.
  const forwarded = process.env.VERCEL === '1'
    ? request.headers.get('x-vercel-forwarded-for')
    : process.env.NODE_ENV !== 'production' ? request.headers.get('x-forwarded-for') : null;
  const ip = forwarded?.split(',')[0]?.trim() || '';
  if (isIP(ip) === 4) return ip;
  if (isIP(ip) === 6) return new URL(`http://[${ip}]/`).hostname.slice(1, -1);
  return 'unknown';
}

async function consume(scope: 'ip' | 'account', identity: string, limit: number) {
  // Store pseudonymous, domain-separated keys, never email addresses or IPs.
  const keyHash = createHash('sha256').update(`moveamotor:mobile-login:${scope}:${identity}`).digest('hex');
  const rows = await prisma.$queryRaw<Counter[]>`
    WITH expired AS (
      SELECT "keyHash" FROM qa_market."MobileLoginRateLimit"
      WHERE "expiresAt" < statement_timestamp() - interval '1 day'
        AND "keyHash" <> ${keyHash}
      ORDER BY "expiresAt"
      LIMIT 100
      FOR UPDATE SKIP LOCKED
    ), cleanup AS (
      DELETE FROM qa_market."MobileLoginRateLimit" AS bucket USING expired
      WHERE bucket."keyHash" = expired."keyHash"
    )
    INSERT INTO qa_market."MobileLoginRateLimit" ("keyHash", "count", "expiresAt")
    VALUES (${keyHash}, 1, statement_timestamp() + interval '15 minutes')
    ON CONFLICT ("keyHash") DO UPDATE SET
      "count" = CASE
        WHEN "MobileLoginRateLimit"."expiresAt" <= statement_timestamp() THEN 1
        ELSE LEAST("MobileLoginRateLimit"."count" + 1, ${limit + 1})
      END,
      "expiresAt" = CASE
        WHEN "MobileLoginRateLimit"."expiresAt" <= statement_timestamp() THEN EXCLUDED."expiresAt"
        ELSE "MobileLoginRateLimit"."expiresAt"
      END
    RETURNING "count",
      GREATEST(1, CEIL(EXTRACT(EPOCH FROM ("expiresAt" - statement_timestamp()))))::integer AS "retryAfterSeconds"
  `;
  const counter = rows[0];
  if (rows.length !== 1 || !counter || !Number.isInteger(counter.count) || counter.count < 1
    || !Number.isInteger(counter.retryAfterSeconds) || counter.retryAfterSeconds < 1) {
    throw new Error('Mobile login rate limit unavailable');
  }
  return {allowed: counter.count <= limit, retryAfterSeconds: counter.retryAfterSeconds};
}

export function checkMobileIpLimit(request: Request) {
  // Allow testers on the same network to sign in and switch roles during a group test.
  return consume('ip', clientIp(request), reviewRequestAllowed(request.headers) ? 90 : 30);
}

export function checkMobileAccountLimit(email: string) {
  // Independent of source IP so rotating addresses cannot reset this limit.
  const normalized = email.trim().toLowerCase();
  const reviewerId = sharedReviewLogins.get(normalized);
  const limit = reviewerId && sharedReviewAccount(reviewerId) ? 48 : 8;
  return consume('account', normalized, limit);
}
